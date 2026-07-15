import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EventCategory } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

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

  @ApiPropertyOptional({
    enum: EventCategory,
    example: EventCategory.CONCERT,
  })
  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @ApiPropertyOptional({
    example: 'https://d34h0er4locxgn.cloudfront.net/layouts/concert-map.svg',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  seat_map_url?: string;

  @ApiPropertyOptional({
    example: 'https://d34h0er4locxgn.cloudfront.net/events/cover.jpg',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  cover_image_url?: string;

  @ApiPropertyOptional({
    example: 'https://d34h0er4locxgn.cloudfront.net/events/thumbnail.jpg',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  thumbnail_url?: string;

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

  @ApiProperty({
    example: 8,
    minimum: 1,
    maximum: 500,
    description: 'Number of check-in staff accounts required for the concert',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  required_staff_count: number;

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
