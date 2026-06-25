import {
  IsString,
  IsArray,
  IsUUID,
  ArrayMinSize,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({ description: 'Concert ID' })
  @IsString()
  @IsUUID()
  concertId: string;

  @ApiProperty({ description: 'Array of seat IDs to reserve' })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  seatIds: string[];

  @ApiProperty({
    description: 'Ticket type ID (optional, resolved from seats)',
    required: false,
  })
  @IsOptional()
  @IsString()
  ticketTypeId?: string;
}
