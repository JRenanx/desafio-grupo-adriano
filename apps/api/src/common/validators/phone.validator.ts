import { registerDecorator, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'isBrazilianPhone', async: false })
export class IsBrazilianPhoneConstraint implements ValidatorConstraintInterface {
  validate(value: string): boolean {
    if (!value) return false;
    const cleaned = value.replace(/\D/g, '');
    // 10 dígitos (fixo) ou 11 dígitos (celular com 9)
    return cleaned.length === 10 || cleaned.length === 11;
  }

  defaultMessage(): string {
    return 'Número de telefone inválido. Use formato brasileiro com DDD.';
  }
}

export function IsBrazilianPhone(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsBrazilianPhoneConstraint,
    });
  };
}
