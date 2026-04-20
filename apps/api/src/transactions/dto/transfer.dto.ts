import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString, Matches } from 'class-validator';

export class TransferDto {
  @ApiProperty({
    example: '12345678-9',
    description: 'Número da conta do destinatário no formato XXXXXXXX-D',
  })
  @IsString()
  @IsNotEmpty({ message: 'Número da conta é obrigatório' })
  @Matches(/^\d{8}-\d$/, {
    message: 'Formato de conta inválido. Use XXXXXXXX-D (ex: 12345678-9)',
  })
  accountNumber: string;

  @ApiProperty({
    example: '425',
    description: 'Código do banco do destinatário',
  })
  @IsString()
  @IsNotEmpty({ message: 'Código do banco é obrigatório' })
  bankCode: string;

  @ApiProperty({ example: 50.0, description: 'Valor da transferência em BRL' })
  @IsNumber({}, { message: 'Valor deve ser um número' })
  @IsPositive({ message: 'Valor deve ser positivo' })
  @IsNotEmpty({ message: 'Valor é obrigatório' })
  amount: number;
}
