import { expect, type Page } from '@playwright/test'

const E2E_AUTH_SECRET = process.env.E2E_AUTH_SECRET ?? 'local-playwright-secret'

interface SeedUserOptions {
  email?: string
  password?: string
  name?: string
}

export async function loginAsSeededUser(page: Page, options: SeedUserOptions = {}) {
  const email = options.email ?? 'e2e-auth@example.com'
  const password = options.password ?? 'Password123!'
  const name = options.name ?? 'E2E Tester'

  const bootstrapResponse = await page.request.post('/api/e2e/auth/bootstrap', {
    headers: {
      'x-e2e-auth-secret': E2E_AUTH_SECRET,
    },
    data: {
      email,
      password,
      name,
      hasSeenDashboardGuide: true,
      targetRoles: ['프론트엔드 개발자'],
      targetIndustries: ['플랫폼 / 인터넷 서비스'],
    },
  })

  expect(bootstrapResponse.ok()).toBeTruthy()

  const loginResponse = await page.request.post('/api/auth/login', {
    data: {
      email,
      password,
    },
  })

  expect(loginResponse.ok()).toBeTruthy()

  return { email, password, name }
}
