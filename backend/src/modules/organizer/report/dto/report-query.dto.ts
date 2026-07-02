import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

export class OrganizerReportQueryDto {
  @ApiPropertyOptional({
    enum: ['7d', '30d', '90d', 'all'],
    default: '30d',
  })
  @IsOptional()
  @IsIn(['7d', '30d', '90d', 'all'])
  range: '7d' | '30d' | '90d' | 'all' = '30d';

  @ApiPropertyOptional({ description: 'Filter reports by owned concert id' })
  @IsOptional()
  @IsUUID()
  concert_id?: string;
}
