import { expect, test } from '@playwright/test'
import { loginAsSeededUser } from './helpers/auth'

test.describe('Real Auth Session', () => {
  test('uses a seeded Supabase session to access protected pages', async ({ page }) => {
    const user = await loginAsSeededUser(page)

    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText(`안녕하세요, ${user.name}님`)).toBeVisible()

    await page.goto('/applications')
    await expect(page).toHaveURL(/\/applications$/)
    await expect(page.getByText('지원 관리').first()).toBeVisible()

    await page.goto('/settings')
    await expect(page).toHaveURL(/\/settings$/)
    await expect(page.getByRole('main').getByText(user.email)).toBeVisible()
    await expect(page.getByText('이메일 링크')).toBeVisible()
  })

  test('logs out from a real authenticated session', async ({ page }) => {
    await loginAsSeededUser(page, {
      email: 'e2e-logout@example.com',
      name: 'E2E Logout',
    })

    await page.goto('/settings')
    await page.getByRole('button', { name: '로그아웃' }).click()

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: '지원 관리를 시작하세요' })).toBeVisible()
  })
})
