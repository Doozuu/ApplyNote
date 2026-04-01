import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'

const bootstrapSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).default('E2E Tester'),
  hasSeenDashboardGuide: z.boolean().optional().default(true),
  targetRoles: z.array(z.string()).optional().default([]),
  targetIndustries: z.array(z.string()).optional().default([]),
})

function isAuthorized(request: Request) {
  const secret = process.env.E2E_AUTH_SECRET
  if (!secret) return false

  return request.headers.get('x-e2e-auth-secret') === secret
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const parsed = bootstrapSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid bootstrap payload' }, { status: 400 })
  }

  const { email, password, name, hasSeenDashboardGuide, targetRoles, targetIndustries } = parsed.data
  const admin = createAdminClient()

  const existingProfile = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  let userId = existingProfile.data?.id ?? null

  if (!userId) {
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    })

    if (created.error || !created.data.user) {
      return NextResponse.json({ error: created.error?.message ?? 'Failed to create e2e user' }, { status: 500 })
    }

    userId = created.data.user.id
  } else {
    const updated = await admin.auth.admin.updateUserById(userId, {
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    })

    if (updated.error) {
      return NextResponse.json({ error: updated.error.message }, { status: 500 })
    }
  }

  const profileUpsert = await admin.from('profiles').upsert({
    id: userId,
    email,
    name,
    target_roles: targetRoles,
    target_industries: targetIndustries,
    has_seen_dashboard_guide: hasSeenDashboardGuide,
  })

  if (profileUpsert.error) {
    return NextResponse.json({ error: profileUpsert.error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    data: {
      userId,
      email,
    },
  })
}
