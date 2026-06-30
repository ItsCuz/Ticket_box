import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSeatBatchDto {
  @ApiProperty()
  @IsOptional()
  @IsUUID()
  ticket_type_id?: string;

  @ApiProperty({ example: 'A' })
  @IsString()
  @MaxLength(20)
  row_label: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  start_number: number;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  @Max(500)
  quantity: number;

  @ApiPropertyOptional({ example: 'zone-vip' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  svg_prefix?: string;
}
