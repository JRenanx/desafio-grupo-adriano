import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';

export class TransferPixDto {
  @ApiProperty({
    example: '12345678901',
    description: 'Chave PIX do destinatário (CPF, telefone, email ou chave aleatória)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Chave PIX é obrigatória' })
  pixKey: string;

  @ApiProperty({ example: 50.0, description: 'Valor da transferência PIX em BRL' })
  @IsNumber({}, { message: 'Valor deve ser um número' })
  @IsPositive({ message: 'Valor deve ser positivo' })
  @IsNotEmpty({ message: 'Valor é obrigatório' })
  amount: number;
}
