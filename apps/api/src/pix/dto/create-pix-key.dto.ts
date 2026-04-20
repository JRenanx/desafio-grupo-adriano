import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PixKeyType } from '@prisma/client';

export class CreatePixKeyDto {
  @ApiProperty({
    enum: PixKeyType,
    example: 'CPF',
    description: 'Tipo da chave PIX: CPF, PHONE, EMAIL ou RANDOM',
  })
  @IsEnum(PixKeyType, { message: 'Tipo de chave PIX inválido' })
  type: PixKeyType;
}
