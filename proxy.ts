import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Next.js 16 renamed `middleware.ts` to `proxy.ts` (same execution model).
// This refreshes the Supabase session cookie on every request and redirects
// unauthenticated/unauthorized users. It's a UX convenience, not the sole
// enforcement point — every Server Function/route still checks auth itself
// (see lib/supabase/server.ts usage in layouts and actions).
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  // /accept-invite and /auth/confirm require a session established via the
  // invite link's one-time token, not a prior login — they're reachable
  // while unauthenticated (auth/confirm creates the session) or authenticated
  // (accept-invite, before profile status flips to 'active').
  const isUnauthenticatedRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/accept-invite') ||
    pathname.startsWith('/auth/confirm');
  const isLoginRoute = pathname.startsWith('/login');

  // getUser() above may have rotated the refresh token and queued new
  // Set-Cookie headers on `response` via setAll(). A redirect must carry
  // those cookies too, or the browser keeps presenting an already-rotated
  // (now invalid) refresh token forever — an infinite login<->dashboard loop.
  const redirectTo = (path: string) => {
    const redirectResponse = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  };

  if (!user && !isUnauthenticatedRoute) {
    return redirectTo('/login');
  }

  if (user && isLoginRoute) {
    return redirectTo('/dashboard');
  }

  if (user && pathname.startsWith('/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return redirectTo('/dashboard');
    }
  }

  return response;
}

export const config = {
  matcher: [
    {
      // Next.js Link prefetching fires concurrent requests for every visible
      // link; each one hitting Supabase's rotating refresh token at once
      // races and invalidates the others, causing a login<->dashboard loop.
      // Skip proxy for prefetch requests — only real navigations need it.
      source: '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
