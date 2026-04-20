import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class DepositDto {
  @ApiProperty({ example: 100.5, description: 'Valor do depósito em BRL' })
  @IsNumber({}, { message: 'Valor deve ser um número' })
  @IsPositive({ message: 'Valor deve ser positivo' })
  @IsNotEmpty({ message: 'Valor é obrigatório' })
  amount: number;
}
