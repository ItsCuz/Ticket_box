import { IsString, IsNumber, IsIn, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InitiatePaymentDto {
  @ApiProperty({ description: 'Order ID' })
  @IsString()
  @IsUUID()
  orderId: string;

  @ApiProperty({ description: 'Payment provider (MOMO or VNPAY)' })
  @IsString()
  @IsIn(['MOMO', 'VNPAY'])
  provider: 'MOMO' | 'VNPAY';

  @ApiProperty({ description: 'Total amount to pay' })
  @IsNumber()
  amount: number;
}
