import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ApplyNoteLogo } from '@/components/brand/applynote-logo'
import { createClient } from '@/lib/supabase/server'
import { OnboardingForm } from '@/features/auth/components/onboarding-form'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] px-4 pt-14">
      {/* Topbar */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b border-[var(--color-border-subtle)] bg-white/90 px-4 backdrop-blur-md md:px-10">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <ApplyNoteLogo />
        </Link>
      </header>

      <OnboardingForm />
    </div>
  )
}
