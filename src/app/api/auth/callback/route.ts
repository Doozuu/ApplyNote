import { createServerClient } from '@supabase/ssr'
import type { EmailOtpType } from '@supabase/supabase-js'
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
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')

  if (searchParams.get('error')) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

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

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      const isNewUser = isFirstSignIn(data.user.created_at, data.user.last_sign_in_at)
      const provider = data.user.app_metadata?.provider === 'google' ? 'google' : 'email'
      return redirect(
        isNewUser && provider === 'google'
          ? `${origin}/onboarding?signup=google`
          : `${origin}${next}`
      )
    }

    return redirect(`${origin}/login?error=auth_failed`)
  }

  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    })

    if (!error && data.user) {
      return redirect(`${origin}${next}`)
    }

    return redirect(`${origin}/login?error=magic_link_expired`)
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
