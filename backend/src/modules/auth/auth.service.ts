import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { generateSecret, generateURI, verifySync } from 'otplib';
import { createHash } from 'crypto';
import axios from 'axios';
import { OAuth2Client } from 'google-auth-library';

import { RedisService } from '../../core/redis/redis.service';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/database/prisma.service';
import { UploadService } from '../upload/upload.service';
import { AUDIT_ACTIONS } from '../../core/audit/audit-events.enum';
import { REDIS_KEYS, REDIS_TTL } from '../../core/redis/redis-keys.constants';
import { ROLE_PERMISSIONS } from '../../core/common/constants/roles.constants';
import {
  LoginDto,
  RegisterDto,
  MfaDto,
  GoogleAuthDto,
  UpdateProfileDto,
  ChangePasswordDto,
} from './dto/auth.dto';
import { UserContext } from '../../core/common/types/user-context.type';
import { Permission } from '../../core/common/constants/permissions.constants';

interface LoginContext {
  ip: string;
  userAgent: string;
  deviceId?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly googleClient: OAuth2Client;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly auditService: AuditService,
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {
    this.googleClient = new OAuth2Client(
      this.configService.get('GOOGLE_CLIENT_ID'),
    );
  }

  // ── Registration ─────────────────────────────────────────────
  async register(
    dto: RegisterDto,
    context: LoginContext,
  ): Promise<{ message: string }> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'An account with this email already exists.',
      });
    }

    const role = await this.prisma.role.findUnique({
      where: { code: 'CUSTOMER' },
    });
    if (!role) {
      throw new HttpException(
        'System configuration error: CUSTOMER role not found',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const newUser = await this.prisma.user.create({
      data: {
        email: dto.email,
        full_name: dto.full_name,
        password_hash: passwordHash,
        phone: dto.phone,
        role_id: role.id,
      },
    });

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.USER_REGISTERED,
      status: 'SUCCESS',
      user_id: newUser.id,
      ip_address: context.ip,
      user_agent: context.userAgent,
      payload: { email: dto.email },
    });

    this.logger.log(`User registered: ${dto.email}`);
    return { message: 'Registration successful. Please login to continue.' };
  }

  // ── Standard Login ────────────────────────────────────────────
  async login(
    dto: LoginDto,
    context: LoginContext,
  ): Promise<{
    access_token?: string;
    refresh_token?: string;
    status?: string;
    mfa_ticket?: string;
    mfa_setup?: { secret: string; otpauth_url: string };
    user?: { id: string; email: string; role: string };
  }> {
    const { ip, userAgent, deviceId } = context;

    // Verify reCAPTCHA v3 if token provided
    if (dto.recaptcha_token) {
      await this.verifyRecaptcha(dto.recaptcha_token, ip);
    }

    // Check account lockout (email-based, before bcrypt to prevent CPU DoS)
    const emailHash = createHash('sha256')
      .update(dto.email.toLowerCase())
      .digest('hex')
      .slice(0, 16);
    const lockoutKey = REDIS_KEYS.ACCOUNT_LOCKOUT(emailHash);
    const isLocked = await this.redisService.exists(lockoutKey);
    if (isLocked) {
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.USER_LOGIN_FAILED,
        status: 'FAILED',
        user_id: null,
        ip_address: ip,
        user_agent: userAgent,
        payload: { reason: 'ACCOUNT_LOCKED', email: dto.email },
      });
      throw new UnauthorizedException({
        code: 'ACCOUNT_TEMPORARILY_LOCKED',
        message:
          'Account temporarily locked due to too many failed attempts. Please try again later.',
      });
    }

    // TODO: query user from DB
    // Simulated user for structure demonstration
    const user = await this.findUserByEmail(dto.email);

    if (!user) {
      await this.handleLoginFailure(ip, dto.email, emailHash);
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.USER_LOGIN_FAILED,
        status: 'FAILED',
        user_id: null,
        ip_address: ip,
        user_agent: userAgent,
        payload: { reason: 'USER_NOT_FOUND', email: dto.email },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const passwordMatch = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );
    if (!passwordMatch) {
      await this.handleLoginFailure(ip, dto.email, emailHash);
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.USER_LOGIN_FAILED,
        status: 'FAILED',
        user_id: user.id,
        ip_address: ip,
        user_agent: userAgent,
        payload: { reason: 'WRONG_PASSWORD', email: dto.email },
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    // Reset login fail counters on success
    await this.redisService.resetLoginFail(REDIS_KEYS.LOGIN_FAIL_COUNTER(ip));
    await this.redisService.del(REDIS_KEYS.ACCOUNT_FAIL_COUNTER(emailHash));

    // Admin requires MFA
    if (user.role === 'ADMIN') {
      const mfaTicket = uuidv4();
      await this.redisService.setMfaTicket(mfaTicket, user.id);

      if (!user.totp_secret) {
        const tempSecret = generateSecret();
        await this.redisService.setTempMfaSecret(mfaTicket, tempSecret);
        const otpauthUrl = generateURI({
          label: user.email,
          issuer: 'TicketBox Admin',
          secret: tempSecret,
        });

        return {
          status: 'MFA_SETUP_REQUIRED',
          mfa_ticket: mfaTicket,
          mfa_setup: {
            secret: tempSecret,
            otpauth_url: otpauthUrl,
          },
        };
      }

      return { status: 'MFA_REQUIRED', mfa_ticket: mfaTicket };
    }

    // Staff requires Device-ID validation
    if (user.role === 'STAFF') {
      if (!deviceId) {
        throw new ForbiddenException({
          code: 'DEVICE_ID_REQUIRED',
          message: 'Device-ID header is required for staff login.',
        });
      }
      // Note: We need a valid concert_id for staff in a real flow.
      // Assuming user has access or we pass a generic check.
      await this.validateStaffDevice(user.id, deviceId, ip, userAgent);
    }

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokenPair(user);

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.USER_LOGIN_SUCCESS,
      status: 'SUCCESS',
      user_id: user.id,
      ip_address: ip,
      user_agent: userAgent,
      payload: { role: user.role, device_id: deviceId },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  // ── Admin MFA ─────────────────────────────────────────────────
  async verifyMfa(
    dto: MfaDto,
    context: LoginContext,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const userId = await this.redisService.getMfaTicket(dto.mfa_ticket);
    if (!userId) {
      throw new UnauthorizedException({
        code: 'MFA_TICKET_EXPIRED',
        message: 'MFA ticket has expired. Please login again.',
      });
    }

    // TODO: get admin user and their TOTP secret from DB
    const user = await this.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'User not found.',
      });
    }

    const isValidOtp = verifySync({
      token: dto.otp_code,
      secret: user.totp_secret || '',
    }).valid;

    if (!isValidOtp) {
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.MFA_FAILED,
        status: 'FAILED',
        user_id: userId,
        ip_address: context.ip,
        user_agent: context.userAgent,
        payload: { reason: 'INVALID_OTP' },
      });
      throw new UnauthorizedException({
        code: 'INVALID_MFA_CODE',
        message: 'Invalid OTP code. Please try again.',
      });
    }

    await this.redisService.deleteMfaTicket(dto.mfa_ticket);

    const { accessToken, refreshToken } = await this.generateTokenPair(user);

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.MFA_SUCCESS,
      status: 'SUCCESS',
      user_id: userId,
      ip_address: context.ip,
      user_agent: context.userAgent,
      payload: {},
    });

    return { access_token: accessToken, refresh_token: refreshToken };
  }

  // ── Admin MFA Setup ───────────────────────────────────────────
  async setupMfa(
    dto: MfaDto,
    context: LoginContext,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const userId = await this.redisService.getMfaTicket(dto.mfa_ticket);
    if (!userId) {
      throw new UnauthorizedException({
        code: 'MFA_TICKET_EXPIRED',
        message: 'MFA ticket has expired. Please login again.',
      });
    }

    const tempSecret = await this.redisService.getTempMfaSecret(dto.mfa_ticket);
    if (!tempSecret) {
      throw new UnauthorizedException({
        code: 'MFA_SETUP_FAILED',
        message: 'MFA setup session expired or invalid.',
      });
    }

    const isValidOtp = verifySync({
      token: dto.otp_code,
      secret: tempSecret,
    }).valid;

    if (!isValidOtp) {
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.MFA_FAILED,
        status: 'FAILED',
        user_id: userId,
        ip_address: context.ip,
        user_agent: context.userAgent,
        payload: { reason: 'INVALID_OTP_SETUP' },
      });
      throw new UnauthorizedException({
        code: 'INVALID_MFA_CODE',
        message: 'Invalid OTP code. Please try again.',
      });
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { totp_secret: tempSecret },
    });

    await this.redisService.deleteMfaTicket(dto.mfa_ticket);
    await this.redisService.deleteTempMfaSecret(dto.mfa_ticket);

    const user = await this.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'User not found.',
      });
    }

    const { accessToken, refreshToken } = await this.generateTokenPair(user);

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.MFA_SUCCESS,
      status: 'SUCCESS',
      user_id: userId,
      ip_address: context.ip,
      user_agent: context.userAgent,
      payload: { setup: true },
    });

    return { access_token: accessToken, refresh_token: refreshToken };
  }

  // ── Refresh Token ─────────────────────────────────────────────
  async refreshToken(
    oldRefreshToken: string,
    context: LoginContext,
  ): Promise<{ access_token: string; new_refresh_token: string }> {
    // TODO: lookup refresh token in DB (hashed)
    const refreshTokenHash = createHash('sha256')
      .update(oldRefreshToken)
      .digest('hex');
    const session = await this.findRefreshTokenSession(refreshTokenHash);

    if (!session) {
      // Token not found — could be theft
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_INVALID',
        message: 'Refresh token is invalid or expired.',
      });
    }

    if (session.is_revoked) {
      // Check if the user's latest token was created within the grace period (e.g. 20 seconds)
      // This handles F5 race conditions without needing an updated_at column
      const latestToken = await this.prisma.refreshToken.findFirst({
        where: { user_id: session.user_id },
        orderBy: { created_at: 'desc' },
      });

      const REUSE_GRACE_PERIOD_MS = 20 * 1000;
      const timeSinceLatestIssued = latestToken
        ? Date.now() - latestToken.created_at.getTime()
        : Infinity;

      if (timeSinceLatestIssued > REUSE_GRACE_PERIOD_MS) {
        // Token reuse detected outside grace period → revoke all sessions for this user
        await this.revokeAllUserSessions(session.user_id);
        this.auditService.publish({
          action_code: AUDIT_ACTIONS.SECURITY_ALERT,
          status: 'FAILED',
          user_id: session.user_id,
          ip_address: context.ip,
          user_agent: context.userAgent,
          payload: { reason: 'REFRESH_TOKEN_REUSE_DETECTED' },
        });
        throw new UnauthorizedException({
          code: 'REFRESH_TOKEN_REUSE',
          message:
            'Security alert: refresh token reuse detected. All sessions revoked.',
        });
      }
      // If within grace period, we proceed to generate a new token
    }

    // Revoke old token and issue new pair
    await this.revokeRefreshToken(refreshTokenHash);
    const user = await this.findUserById(session.user_id);
    if (!user)
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'User not found.',
      });

    const { accessToken, refreshToken: newRefreshToken } =
      await this.generateTokenPair(user);

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.TOKEN_REFRESH,
      status: 'SUCCESS',
      user_id: session.user_id,
      ip_address: context.ip,
      user_agent: context.userAgent,
      payload: {},
    });

    return { access_token: accessToken, new_refresh_token: newRefreshToken };
  }

  // ── Logout ────────────────────────────────────────────────────
  async logout(
    accessToken: string,
    refreshToken: string | undefined,
    user: UserContext,
    context: LoginContext,
  ): Promise<{ message: string }> {
    // Blacklist the access token
    const tokenSignature = accessToken.split('.')[2] || '';
    const sigHash = createHash('sha256')
      .update(tokenSignature)
      .digest('hex')
      .slice(0, 32);
    const remainingTtl = Math.max(
      0,
      (user.exp || 0) - Math.floor(Date.now() / 1000),
    );

    if (remainingTtl > 0) {
      await this.redisService.blacklistJwt(
        REDIS_KEYS.BLACKLIST_JWT(sigHash),
        remainingTtl,
      );
    }

    // Revoke refresh token
    if (refreshToken) {
      const refreshTokenHash = createHash('sha256')
        .update(refreshToken)
        .digest('hex');
      await this.revokeRefreshToken(refreshTokenHash);
    }

    this.auditService.publish({
      action_code: AUDIT_ACTIONS.USER_LOGOUT,
      status: 'SUCCESS',
      user_id: user.sub,
      ip_address: context.ip,
      user_agent: context.userAgent,
      payload: {},
    });

    return { message: 'Logged out successfully.' };
  }

  // ── Google OAuth ──────────────────────────────────────────────
  async googleLogin(
    dto: GoogleAuthDto,
    context: LoginContext,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    is_new_user: boolean;
    user: { id: string; email: string; role: string };
  }> {
    const ticket = await this.googleClient.verifyIdToken({
      idToken: dto.id_token,
      audience: this.configService.get('GOOGLE_CLIENT_ID'),
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new UnauthorizedException({
        code: 'INVALID_GOOGLE_TOKEN',
        message: 'Invalid Google token.',
      });
    }

    // Upsert user with CUSTOMER role
    const user = await this.upsertGoogleUser(
      payload.email,
      payload.name || '',
      payload.sub,
    );
    const { accessToken, refreshToken } = await this.generateTokenPair(user);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      is_new_user: user.is_new,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  // ── Private Helpers ───────────────────────────────────────────

  private async generateTokenPair(user: {
    id: string;
    email: string;
    role: string;
    permissions?: Permission[];
  }): Promise<{ accessToken: string; refreshToken: string }> {
    const permissions = user.permissions ?? (ROLE_PERMISSIONS[user.role] || []);

    const jwtPayload: Omit<UserContext, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      roles: [user.role],
      permissions,
    };

    const accessToken = this.jwtService.sign(jwtPayload, {
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = uuidv4() + '-' + uuidv4();
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    // TODO: store refresh token hash in DB with user_id, is_revoked=false, expires_at=+7d
    await this.storeRefreshToken(user.id, refreshTokenHash);

    return { accessToken, refreshToken };
  }

  private async verifyRecaptcha(token: string, ip: string): Promise<void> {
    try {
      const secretKey = this.configService.get<string>(
        'RECAPTCHA_SECRET_KEY',
        '',
      );
      const minScore = parseFloat(
        this.configService.get('RECAPTCHA_MIN_SCORE', '0.5'),
      );

      const response = await axios.post<{ success: boolean; score: number }>(
        'https://www.google.com/recaptcha/api/siteverify',
        null,
        {
          params: { secret: secretKey, response: token, remoteip: ip },
          timeout: 3000,
        },
      );

      if (!response.data.success || response.data.score < minScore) {
        throw new HttpException(
          {
            code: 'RECAPTCHA_FAILED',
            message: 'reCAPTCHA verification failed. Please try again.',
          },
          HttpStatus.FORBIDDEN,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.warn('reCAPTCHA verification error (non-critical):', error);
    }
  }

  private async validateStaffDevice(
    staffId: string,
    deviceId: string,
    ip: string,
    userAgent: string,
  ): Promise<void> {
    const isValidDevice = await this.checkDeviceBinding(staffId, deviceId);

    if (!isValidDevice) {
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.DEVICE_MISMATCH,
        status: 'FAILED',
        user_id: staffId,
        ip_address: ip,
        user_agent: userAgent,
        payload: {
          device_id: deviceId,
          reason: 'DEVICE_NOT_REGISTERED',
        },
      });
      throw new ForbiddenException({
        code: 'DEVICE_NOT_REGISTERED',
        message: 'This device is not registered for the assigned user.',
      });
    }
  }

  private async handleLoginFailure(
    ip: string,
    email: string,
    emailHash: string,
  ): Promise<void> {
    // IP-based rate limiting
    const ipKey = REDIS_KEYS.LOGIN_FAIL_COUNTER(ip);
    const ipCount = await this.redisService.incrementLoginFail(ipKey);

    if (ipCount >= 5) {
      await this.redisService.blacklistIp(
        REDIS_KEYS.BLACKLIST_IP(ip),
        REDIS_TTL.BLACKLIST_IP,
      );
      this.logger.warn(
        `IP ${ip} blacklisted after ${ipCount} failed login attempts`,
      );
    }

    // Email/Account-based lockout (prevents multi-IP brute force)
    const accountKey = REDIS_KEYS.ACCOUNT_FAIL_COUNTER(emailHash);
    const accountCount = await this.redisService.incrementLoginFail(accountKey);
    // Set window TTL on first failure
    if (accountCount === 1) {
      await this.redisService.set(
        accountKey,
        accountCount.toString(),
        REDIS_TTL.ACCOUNT_FAIL_WINDOW,
      );
    }

    if (accountCount >= 10) {
      await this.redisService.set(
        REDIS_KEYS.ACCOUNT_LOCKOUT(emailHash),
        '1',
        REDIS_TTL.ACCOUNT_LOCKOUT,
      );
      this.logger.warn(
        `Account ${email} locked after ${accountCount} failed login attempts`,
      );
    }
  }

  private async findUserByEmail(email: string): Promise<{
    id: string;
    email: string;
    password_hash: string;
    role: string;
    totp_secret: string | null;
  } | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      password_hash: user.password_hash,
      role: user.role.code,
      totp_secret: user.totp_secret,
    };
  }

  private async findUserById(id: string): Promise<{
    id: string;
    email: string;
    role: string;
    password_hash: string;
    totp_secret: string | null;
    is_new: boolean;
    permissions?: Permission[];
  } | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      role: user.role.code,
      password_hash: user.password_hash,
      totp_secret: user.totp_secret,
      is_new: false,
    };
  }

  private async findRefreshTokenSession(hash: string): Promise<{
    user_id: string;
    is_revoked: boolean;
  } | null> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { token_hash: hash },
    });
    if (!token) return null;
    return {
      user_id: token.user_id,
      is_revoked: token.is_revoked,
    };
  }

  private async storeRefreshToken(userId: string, hash: string): Promise<void> {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: {
        user_id: userId,
        token_hash: hash,
        is_revoked: false,
        expires_at: expiresAt,
      },
    });
  }

  private async revokeRefreshToken(hash: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { token_hash: hash },
      data: { is_revoked: true },
    });
  }

  private async revokeAllUserSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { user_id: userId },
      data: { is_revoked: true },
    });
  }

  private async checkDeviceBinding(
    staffId: string,
    deviceId: string,
  ): Promise<boolean> {
    const device = await this.prisma.checkinDevice.findFirst({
      where: { staff_id: staffId, device_code: deviceId },
    });
    return !!device;
  }

  private async upsertGoogleUser(
    email: string,
    name: string,
    googleId: string,
  ): Promise<{
    id: string;
    email: string;
    role: string;
    is_new: boolean;
    permissions?: Permission[];
  }> {
    const role = await this.prisma.role.findUnique({
      where: { code: 'CUSTOMER' },
    });
    if (!role) throw new Error('Role CUSTOMER not found in DB');

    let user = await this.prisma.user.findUnique({ where: { email } });
    let is_new = false;

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          full_name: name,
          password_hash: '',
          google_id: googleId,
          role_id: role.id,
        },
      });
      is_new = true;
    } else if (!user.google_id) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { google_id: googleId },
      });
    }

    return { id: user.id, email: user.email, role: 'CUSTOMER', is_new };
  }

  // ── Profile Management ─────────────────────────────────────
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        avatar_url: true,
        password_hash: true,
        role: {
          select: { code: true },
        },
      },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        avatar_url: user.avatar_url,
        has_password: user.password_hash !== '',
        role: user.role.code,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const userToUpdate = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatar_url: true },
    });

    const dataToUpdate: any = {};
    if (dto.full_name !== undefined) dataToUpdate.full_name = dto.full_name;
    if (dto.phone !== undefined) dataToUpdate.phone = dto.phone;
    if (dto.avatar_url !== undefined) {
      dataToUpdate.avatar_url = dto.avatar_url;
      // Delete old avatar from S3 if changed
      if (
        userToUpdate?.avatar_url &&
        userToUpdate.avatar_url !== dto.avatar_url
      ) {
        this.uploadService.deleteFile(userToUpdate.avatar_url).catch((err) => {
          this.logger.error(
            'Failed to delete old avatar from S3: ' + err.message,
          );
        });
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        avatar_url: true,
        role: {
          select: { code: true },
        },
      },
    });

    const mappedUser = {
      sub: user.id,
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      avatar_url: user.avatar_url,
      roles: user.role ? [user.role.code] : [],
      permissions: [],
    };

    return {
      success: true,
      data: mappedUser,
      message: 'Profile updated successfully',
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) throw new UnauthorizedException('User not found');

    // If user does not have a password yet (e.g. Google Login), they don't need to provide current_password
    if (user.password_hash !== '') {
      if (!dto.current_password) {
        throw new ConflictException('Vui lòng nhập mật khẩu hiện tại');
      }
      const isMatch = await bcrypt.compare(
        dto.current_password,
        user.password_hash,
      );
      if (!isMatch) {
        throw new ConflictException('Mật khẩu hiện tại không chính xác');
      }
    }

    const newHash = await bcrypt.hash(dto.new_password, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password_hash: newHash },
    });

    // Optionally clear all refresh tokens to force re-login on other devices
    await this.prisma.refreshToken.updateMany({
      where: { user_id: userId },
      data: { is_revoked: true },
    });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  async getLoginHistory(userId: string) {
    return this.prisma.auditLog.findMany({
      where: {
        user_id: userId,
        action_code: {
          in: ['USER_LOGIN_SUCCESS', 'USER_LOGIN_FAILED'],
        },
      },
      orderBy: { created_at: 'desc' },
      take: 10,
      select: {
        id: true,
        action_code: true,
        status: true,
        ip_address: true,
        user_agent: true,
        created_at: true,
      },
    });
  }
}
