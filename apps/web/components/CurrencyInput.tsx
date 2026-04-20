'use client';

import { useState } from 'react';

interface CurrencyInputProps {
  name?: string;
  required?: boolean;
  style?: React.CSSProperties;
  className?: string;
  placeholder?: string;
}

export default function CurrencyInput({
  name = 'amount',
  required = true,
  style,
  className = 'form-input',
  placeholder = 'R$ 0,00',
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState('');
  const [rawValue, setRawValue] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // Remove all non-digits
    value = value.replace(/\D/g, '');

    if (value === '') {
      setDisplayValue('');
      setRawValue('');
      return;
    }

    // Convert to number and format as currency
    const numberValue = parseInt(value, 10) / 100;

    // Store raw numeric value for form submission (using dot decimal format for Float parsing)
    setRawValue(numberValue.toFixed(2));

    // Format display value as BRL
    const formatted = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(numberValue);

    setDisplayValue(formatted);
  };

  return (
    <>
      <input
        type="text"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className={className}
        required={required}
        style={style}
      />
      {/* Hidden input actually sends the numeric value in the FormData */}
      <input type="hidden" name={name} value={rawValue} />
    </>
  );
}
