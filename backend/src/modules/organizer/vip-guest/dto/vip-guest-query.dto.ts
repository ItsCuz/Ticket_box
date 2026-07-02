import { ApiPropertyOptional } from '@nestjs/swagger';
import { GuestStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class VipGuestQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Transform(({ value }) => Number(value ?? 1))
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @Transform(({ value }) => Number(value ?? 10))
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @ApiPropertyOptional({ description: 'Filter by owned concert id' })
  @IsOptional()
  @IsUUID()
  concert_id?: string;

  @ApiPropertyOptional({ enum: GuestStatus })
  @IsOptional()
  @IsEnum(GuestStatus)
  status?: GuestStatus;

  @ApiPropertyOptional({
    description: 'Search by name, email, phone, or guest code',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
