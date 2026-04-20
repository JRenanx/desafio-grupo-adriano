import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Carteira Digital | Sua carteira financeira',
  description: 'Carteira financeira digital para depósitos, transferências e gerenciamento de saldo em BRL.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
