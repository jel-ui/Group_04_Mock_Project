import { expect, type Locator, type Page } from '@playwright/test';
import { PAGE_LOAD_TIMEOUT } from '../support/pageLoad';

export function fieldBox(scope: Page | Locator, label: string) {
    const page = 'page' in scope ? scope.page() : scope;
    return scope.locator('.oxd-input-group').filter({ has: page.getByText(label, { exact: true }) });
}

export async function selectOption(page: Page, dropdown: Locator, option: string) {
    await dropdown.click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await expect(dropdown).toHaveText(option);
}

export function toast(page: Page, text: string) {
    return page.locator('.oxd-toast').filter({ hasText: text });
}

export async function expectToast(page: Page, text: string) {
    await expect(toast(page, text)).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
}
