import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength, Matches } from 'class-validator';
import { IsCPF } from '../../common/validators/cpf.validator';
import { IsBrazilianPhone } from '../../common/validators/phone.validator';

export class RegisterDto {
  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  name: string;

  @ApiProperty({ example: '529.982.247-25', description: 'CPF válido (com ou sem formatação)' })
  @IsString()
  @IsNotEmpty({ message: 'CPF é obrigatório' })
  @IsCPF({ message: 'CPF inválido — verifique os dígitos' })
  cpf: string;

  @ApiProperty({ example: '(11) 99999-1234', description: 'Telefone com DDD' })
  @IsString()
  @IsNotEmpty({ message: 'Telefone é obrigatório' })
  @IsBrazilianPhone({ message: 'Telefone inválido — use formato com DDD' })
  phone: string;

  @ApiProperty({ example: 'joao@email.com' })
  @IsEmail({}, { message: 'E-mail inválido' })
  @IsNotEmpty({ message: 'E-mail é obrigatório' })
  email: string;

  @ApiProperty({ example: 'Senha@123', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  @Matches(/^(?=.*[A-Z])(?=.*[!@#$&*])(?=.*[0-9]).{8,}$/, {
    message: 'Senha deve ter pelo menos 1 letra maiúscula, 1 número e 1 caractere especial (!@#$&*)',
  })
  password: string;
}
