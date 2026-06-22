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
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto, MfaDto, GoogleAuthDto } from './dto/auth.dto';
import { Public } from '../../core/gateway/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/gateway/guards/jwt-auth.guard';
import { CurrentUser } from '../../core/gateway/decorators/current-user.decorator';
import type { UserContext } from '../../core/common/types/user-context.type';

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
        sameSite: 'strict',
        path: '/api/v1/auth/refresh',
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
      sameSite: 'strict',
      path: '/api/v1/auth/refresh',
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
    if (!oldRefreshToken) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        code: 'REFRESH_TOKEN_MISSING',
        message: 'No refresh token found.',
      });
    }

    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };
    const result = await this.authService.refreshToken(
      oldRefreshToken,
      context,
    );

    // Rotate refresh token cookie
    res.cookie('refresh_token', result.new_refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth/refresh',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { success: true, data: { access_token: result.access_token } };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and invalidate tokens' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: UserContext,
  ) {
    const authHeader = req.headers.authorization || '';
    const accessToken = authHeader.replace('Bearer ', '');
    const refreshToken = req.cookies?.['refresh_token'] as string | undefined;
    const context = {
      ip: this.getIp(req),
      userAgent: req.headers['user-agent'] || '',
    };

    const result = await this.authService.logout(
      accessToken,
      refreshToken,
      user,
      context,
    );

    // Clear refresh token cookie
    res.clearCookie('refresh_token', { path: '/api/v1/auth/refresh' });

    return { success: true, data: result };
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
      sameSite: 'strict',
      path: '/api/v1/auth/refresh',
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

  private getIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1'
    );
  }
}
