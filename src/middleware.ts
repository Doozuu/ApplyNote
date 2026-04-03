import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_PATHS = ['/login', '/', '/landing-capture']
const AUTH_PATHS = ['/login']

function isInvalidSessionError(message?: string | null) {
  const normalized = (message ?? '').toLowerCase()

  return (
    normalized.includes('invalid refresh token') ||
    normalized.includes('refresh token') ||
    normalized.includes('auth session missing') ||
    normalized.includes('session missing') ||
    normalized.includes('jwt expired')
  )
}

function clearSupabaseCookies(request: NextRequest, response: NextResponse) {
  request.cookies.getAll().forEach(({ name }) => {
    if (name.startsWith('sb-')) {
      response.cookies.delete(name)
    }
  })

  return response
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (process.env.NODE_ENV === 'production' && pathname.startsWith('/landing-capture')) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  const response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.startsWith('/legal')
  const isAuthPath = AUTH_PATHS.some((p) => pathname.startsWith(p))
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error && isInvalidSessionError(error.message)) {
    if (!isPublic && !pathname.startsWith('/api')) {
      return clearSupabaseCookies(
        request,
        NextResponse.redirect(new URL('/login', request.url))
      )
    }

    return clearSupabaseCookies(request, response)
  }

  // 로그인된 유저가 auth 페이지 접근 시 → dashboard로
  if (user && isAuthPath) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // 비로그인 유저가 app 페이지 접근 시 → login으로
  if (!user && !isPublic && !pathname.startsWith('/api')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
