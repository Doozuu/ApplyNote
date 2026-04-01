import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function isFirstSignIn(createdAt: string | null | undefined, lastSignInAt: string | null | undefined) {
  if (!createdAt || !lastSignInAt) {
    return false
  }

  const createdTime = new Date(createdAt).getTime()
  const lastSignInTime = new Date(lastSignInAt).getTime()

  if (Number.isNaN(createdTime) || Number.isNaN(lastSignInTime)) {
    return false
  }

  return Math.abs(lastSignInTime - createdTime) < 60_000
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  // Supabase가 에러를 query param으로 돌려보내는 경우 (만료된 매직 링크 등)
  const errorCode = searchParams.get('error_code')
  if (errorCode === 'otp_expired') {
    return NextResponse.redirect(`${origin}/login?error=expired`)
  }
  if (searchParams.get('error')) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

  if (code) {
    // 세션 쿠키를 redirect 응답에 직접 심기 위해 쿠키 목록을 수집
    const cookiesToSet: Array<{ name: string; value: string; options: Record<string, unknown> }> = []

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookies) {
            cookiesToSet.push(...cookies)
          },
        },
      }
    )

    // 쿠키를 redirect 응답에 붙여서 반환하는 헬퍼
    const redirect = (url: string) => {
      const response = NextResponse.redirect(url)
      cookiesToSet.forEach(({ name, value, options }) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        response.cookies.set(name, value, options as any)
      )
      return response
    }

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      const isNewUser = isFirstSignIn(data.user.created_at, data.user.last_sign_in_at)
      return redirect(isNewUser ? `${origin}/onboarding` : `${origin}${next}`)
    }

    if (error?.message?.toLowerCase().includes('expired')) {
      return redirect(`${origin}/login?error=expired`)
    }

    return redirect(`${origin}/login?error=auth_failed`)
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
