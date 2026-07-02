import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TicketZoneType } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateTicketTypeDto {
  @ApiProperty({ example: 'SVIP' })
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  @Matches(/^[A-Z0-9_-]+$/)
  code: string;

  @ApiProperty({ example: 'Super VIP' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 2500000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ example: 'VND', default: 'VND' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @ApiProperty({ example: 500 })
  @IsInt()
  @Min(1)
  @Max(100000)
  total_quantity: number;

  @ApiPropertyOptional({ example: 2, default: 2 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  max_per_user?: number;

  @ApiPropertyOptional({
    enum: TicketZoneType,
    default: TicketZoneType.SEATING,
  })
  @IsOptional()
  @IsEnum(TicketZoneType)
  type?: TicketZoneType;

  @ApiPropertyOptional({ example: '#8B5CF6' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  color_code?: string;

  @ApiPropertyOptional({ example: 'zone_vip' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  svg_ref?: string;

  @ApiPropertyOptional({ example: 'https://cdn.ticketbox.local/maps/vip.svg' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  detailed_map_url?: string;

  @ApiPropertyOptional({ example: '2026-10-01T02:00:00.000Z' })
  @IsOptional()
  @ValidateIf((_object, value) => value !== '')
  @IsDateString()
  sales_starts_at?: string;

  @ApiPropertyOptional({ example: '2026-12-20T10:00:00.000Z' })
  @IsOptional()
  @ValidateIf((_object, value) => value !== '')
  @IsDateString()
  sales_ends_at?: string;
}
