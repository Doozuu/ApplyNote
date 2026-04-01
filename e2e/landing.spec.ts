import { expect, test } from '@playwright/test'

test.describe('Landing Page', () => {
  test('shows the core hero and lets the user move to login', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: /흩어진 지원 정보를/i })).toBeVisible()
    await expect(page.getByText('공고부터 회고까지, 한 흐름 안에서')).toBeVisible()
    await expect(page.getByText('Step 01')).toBeVisible()
    await expect(page.getByText('Step 02')).toBeVisible()
    await expect(page.getByText('Step 03')).toBeVisible()

    await page.getByRole('navigation').getByRole('link', { name: '로그인' }).click()

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: '지원 관리를 시작하세요' })).toBeVisible()
  })
})
