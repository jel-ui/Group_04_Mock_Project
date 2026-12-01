import type { Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { config } from './config';
import { PAGE_LOAD_TIMEOUT } from './pageLoad';

export const AUTH_FILE = `test-results/auth-${process.env.CUCUMBER_WORKER_ID ?? 0}.json`;

const isLoginUrl = (url: URL | string) => /\/auth\/login/.test(url.toString());

export async function logIn(page: Page) {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login(config.username, config.password);
    try {
        await page.waitForURL((url) => !isLoginUrl(url), { waitUntil: 'domcontentloaded', timeout: PAGE_LOAD_TIMEOUT });
    } catch {
        throw new Error(`[WEBSITE SLOW] Login did not finish. Current URL: ${page.url()}`);
    }
}

export async function openUrl(page: Page, path: string) {
    await page.goto(path);
    if (!isLoginUrl(page.url())) return;
    await logIn(page);
    await page.context().storageState({ path: AUTH_FILE });
    await page.goto(path);
}
