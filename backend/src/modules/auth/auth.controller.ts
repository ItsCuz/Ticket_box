import {
  Controller,
  Post,
  Body,
  Req,
  Res,
  Headers,
  HttpCode,
  HttpStatus,
  UseGuards,
  Get,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  LoginDto,
  RegisterDto,
  MfaDto,
  GoogleAuthDto,
  UpdateProfileDto,
  ChangePasswordDto,
} from './dto/auth.dto';
import { Public } from '../../core/gateway/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/gateway/guards/jwt-auth.guard';
import { CurrentUser } from '../../core/gateway/decorators/current-user.decorator';
import type { UserContext } from '../../core/common/types/user-context.type';
import { Put } from '@nestjs/common';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new audience account' })
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };
    return this.authService.register(dto, context);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiHeader({
    name: 'Device-ID',
    required: false,
    description: 'Required for Staff role',
  })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('device-id') deviceId?: string,
  ) {
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
      deviceId,
    };

    const result = await this.authService.login(dto, context);

    // Set refresh token in HttpOnly cookie if present
    if (result.refresh_token) {
      res.cookie('refresh_token', result.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });
    }

    const { refresh_token: _rt, ...responseBody } = result;
    return { success: true, data: responseBody };
  }

  @Public()
  @Post('mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Admin MFA OTP code' })
  async verifyMfa(
    @Body() dto: MfaDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };
    const result = await this.authService.verifyMfa(dto, context);

    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { success: true, data: { access_token: result.access_token } };
  }

  @Public()
  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Setup Admin MFA' })
  async setupMfa(
    @Body() dto: MfaDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };
    const result = await this.authService.setupMfa(dto, context);

    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { success: true, data: { access_token: result.access_token } };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using HttpOnly cookie' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const oldRefreshToken = req.cookies?.['refresh_token'] as
      | string
      | undefined;

    console.log(
      '[AuthController] Received refresh token from cookies:',
      !!oldRefreshToken,
    );

    if (!oldRefreshToken) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_MISSING',
        message: 'No refresh token found.',
      });
    }

    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };

    try {
      const result = await this.authService.refreshToken(
        oldRefreshToken,
        context,
      );

      // Rotate refresh token cookie
      res.cookie('refresh_token', result.new_refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return { success: true, data: { access_token: result.access_token } };
    } catch (error) {
      res.clearCookie('refresh_token', { path: '/' });
      throw error;
    }
  }

  @Public() // Allow public so even if access_token expired, they can still clear the cookie
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and invalidate tokens' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const authHeader = req.headers.authorization || '';
    const accessToken = authHeader.replace('Bearer ', '');
    const refreshToken = req.cookies?.['refresh_token'] as string | undefined;
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };

    try {
      // Decode access token to get user context if possible
      let userContext: any = null;
      if (accessToken) {
        try {
          const decoded = this.authService['jwtService'].decode(accessToken);
          if (decoded)
            userContext = {
              sub: decoded.sub || decoded.id,
              email: decoded.email,
              role: decoded.role,
            };
        } catch (e) {}
      }

      await this.authService.logout(
        accessToken,
        refreshToken,
        userContext,
        context,
      );
    } catch (error) {
      // Ignore errors during logout (e.g., token already invalid) to ensure cookie is always cleared
    }

    // Clear refresh token cookie
    res.clearCookie('refresh_token', { path: '/' });

    return { success: true, data: null };
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with Google OAuth (Customer only)' })
  async googleLogin(
    @Body() dto: GoogleAuthDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };
    const result = await this.authService.googleLogin(dto, context);

    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      success: true,
      data: {
        access_token: result.access_token,
        is_new_user: result.is_new_user,
        user: result.user,
      },
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: UserContext) {
    return this.authService.getProfile(user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put('me')
  @ApiOperation({ summary: 'Update current user profile' })
  async updateProfile(
    @CurrentUser() user: UserContext,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(user.sub, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put('me/password')
  @ApiOperation({ summary: 'Change current user password' })
  async changePassword(
    @CurrentUser() user: UserContext,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.sub, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me/login-history')
  @ApiOperation({ summary: 'Get current user login history' })
  async getLoginHistory(@CurrentUser() user: UserContext) {
    return this.authService.getLoginHistory(user.sub);
  }

  private getIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1'
    );
  }
}
