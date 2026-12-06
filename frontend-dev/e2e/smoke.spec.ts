import { test, expect } from '@playwright/test';

test.describe('The Margin E2E Smoke Journeys', () => {
  test('reader navigates from home to journal, search, and admin login', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('header')).toBeVisible();

    await page.goto('/blog');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto('/search');
    await expect(page.locator('input[type="text"]')).toBeVisible();

    await page.goto('/admin');
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
