import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicPaths = ['/login', '/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get('accessToken')?.value;

  // Se está em rota pública e tem token, redireciona pro dashboard
  if (publicPaths.includes(pathname) && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Se está em rota protegida e não tem token, redireciona pro login
  if (!publicPaths.includes(pathname) && pathname !== '/' && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Rota raiz redireciona baseado em autenticação
  if (pathname === '/') {
    if (token) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/register', '/dashboard/:path*'],
};
