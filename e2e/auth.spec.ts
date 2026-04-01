import { expect, test } from '@playwright/test'

test.describe('Auth Flow', () => {
  test('submits the magic-link form and shows the sent state', async ({ page }) => {
    await page.route('**/api/auth/magic-link', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    })

    await page.goto('/login')

    await page.getByPlaceholder('이메일 주소 입력').fill('e2e@example.com')
    await page.getByRole('button', { name: '이메일로 시작하기' }).click()

    await expect(page.getByText('이메일을 확인해주세요')).toBeVisible()
    await expect(page.getByText('e2e@example.com')).toBeVisible()
    await expect(page.getByRole('button', { name: '링크 다시 보내기' })).toBeVisible()
  })
})
