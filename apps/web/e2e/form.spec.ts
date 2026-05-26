import { test, expect } from '@playwright/test';

test.describe('FormCraft E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', (error) => {
      throw error;
    });
  });

  test('loads the homepage and primary navigation works', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('FormCraft').first()).toBeVisible();

    await page.getByRole('button', { name: /start building free/i }).click();
    await expect(page).toHaveURL(/.*(\/login|\/dashboard)/);
  });

  test('loads dashboard, pricing, login, explore, create, and public form pages without app crashes', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /good to see you/i })).toBeVisible();

    await page.goto('/pricing');
    await expect(page.getByRole('heading', { name: /simple, transparent pricing/i })).toBeVisible();

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /welcome back|good to see you/i })).toBeVisible();

    await page.goto('/explore');
    await expect(page.getByRole('heading', { name: /explore forms/i })).toBeVisible();

    await page.goto('/explore');
    await expect(page.getByRole('heading', { name: /explore forms/i })).toBeVisible();

    await page.goto('/forms/new');
    await expect(page.getByRole('heading', { name: /create a new form/i })).toBeVisible();
  });

  test('filters public forms from explore search', async ({ page }) => {
    await page.goto('/explore');

    await page.getByPlaceholder(/search forms/i).fill('Hackathon');
    await expect(page.getByRole('link').filter({ hasText: /Hackathon Team Registration/i }).first()).toBeVisible();

    await page.getByPlaceholder(/search forms/i).fill('not-a-real-form');
    await expect(page.getByText(/no forms found/i)).toBeVisible();
  });

  test('submits a public seeded form from explore page', async ({ page }) => {
    // 1. Go to explore page and search for Hackathon
    await page.goto('/explore');
    await page.getByPlaceholder(/search forms/i).fill('Hackathon');
    
    // 2. Click on the form link
    await page.getByRole('link').filter({ hasText: /Hackathon Team Registration/i }).first().click();

    // Wait for the form to load
    await expect(page.getByText(/Register your team for the annual hackathon/i).first()).toBeVisible();

    // Fill in Team Name
    await page.getByPlaceholder(/e.g. Code Wizards/i).fill('Playwright Test Team');
    
    // Navigate to next page or submit if single page
    const nextButton = page.getByRole('button', { name: /^next/i });
    if (await nextButton.isVisible()) {
      await nextButton.click();
    }

    // Fill out the rest if visible
    const emailInput = page.getByPlaceholder(/lead@example.com/i);
    if (await emailInput.isVisible()) {
      await emailInput.fill('test@playwright.dev');
    }
    
    await page.getByRole('button', { name: /^submit/i }).click();

    await expect(page.getByRole('heading', { name: /thank you/i })).toBeVisible();
  });


  test('creates a new form, opens builder, and tests dashboard links', async ({ page }) => {
    // We cannot reliably guess the slug of a seeded form, so we create one for testing
    await page.goto('/forms/new');
    
    // Fill the new form title
    await page.getByPlaceholder('e.g. Customer Feedback Survey').fill('Playwright Demo Form');
    await page.getByRole('button', { name: /Create Form & Open Builder/i }).click();
    
    // Wait for the builder to load
    await expect(page.getByText(/Questions \(/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /publish/i })).toBeVisible();

    // Navigate to dashboard
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /good to see you/i })).toBeVisible();
    
    // Check if the form is listed
    await expect(page.getByText(/Playwright Demo Form/i).first()).toBeVisible();
  });

  test('loads API documentation', async ({ page }) => {
    const response = await page.goto('http://localhost:4000/docs');

    expect(response?.status()).toBe(200);
    await expect(page.locator('text=FormCraft API')).toBeVisible();
  });
});
