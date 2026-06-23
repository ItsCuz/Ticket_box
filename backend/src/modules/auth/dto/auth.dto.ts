import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsUUID,
  IsIn,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePassword@123' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  full_name: string;

  @ApiPropertyOptional({ example: '0912345678' })
  @IsOptional()
  @IsString()
  phone?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePassword@123' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ description: 'reCAPTCHA v3 token' })
  @IsOptional()
  @IsString()
  recaptcha_token?: string;
}

export class MfaDto {
  @ApiProperty({ description: 'Temporary MFA ticket from login step 1' })
  @IsString()
  mfa_ticket: string;

  @ApiProperty({ example: '123456', description: '6-digit TOTP code' })
  @IsString()
  @Matches(/^\d{6}$/)
  otp_code: string;
}

export class RefreshTokenDto {
  // Refresh token comes from HttpOnly cookie, no body needed
}

export class GoogleAuthDto {
  @ApiProperty({ description: 'Google ID Token from Google Sign-In' })
  @IsString()
  id_token: string;
}

export class StaffLoginDto extends LoginDto {
  // Device-ID comes from header, handled in controller
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Nguyen Van A' })
  @IsOptional()
  @IsString()
  full_name?: string;

  @ApiPropertyOptional({ example: '0912345678' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'https://...' })
  @IsOptional()
  @IsString()
  avatar_url?: string;
}

export class ChangePasswordDto {
  @ApiPropertyOptional({ example: 'OldPassword@123' })
  @IsOptional()
  @IsString()
  current_password?: string;

  @ApiProperty({ example: 'NewPassword@123' })
  @IsString()
  @MinLength(8)
  new_password: string;
}
