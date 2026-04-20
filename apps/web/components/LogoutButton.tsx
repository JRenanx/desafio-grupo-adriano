'use client';

import { logoutAction } from '@/lib/actions';

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="btn btn-secondary btn-full btn-sm">
        Sair
      </button>
    </form>
  );
}
