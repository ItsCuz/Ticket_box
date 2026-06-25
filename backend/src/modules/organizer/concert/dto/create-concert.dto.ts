import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateConcertDto {
  @ApiProperty({ example: 'TicketBox Live Concert 2026' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  artist_name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ example: 'My Dinh National Stadium' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  venue_name: string;

  @ApiPropertyOptional({ example: 'Nam Tu Liem, Ha Noi' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  venue_address?: string;

  @ApiProperty({ example: '2026-12-20T12:00:00.000Z' })
  @IsDateString()
  starts_at: string;

  @ApiPropertyOptional({ example: '2026-12-20T16:00:00.000Z' })
  @IsOptional()
  @ValidateIf((_object, value) => value !== '')
  @IsDateString()
  ends_at?: string;

  @ApiProperty({ example: '2026-10-01T02:00:00.000Z' })
  @IsDateString()
  sales_starts_at: string;

  @ApiProperty({ example: '2026-12-20T10:00:00.000Z' })
  @IsDateString()
  sales_ends_at: string;
}
