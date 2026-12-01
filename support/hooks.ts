import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout, setParallelCanAssign } from '@cucumber/cucumber';
import { chromium, firefox, webkit, type Browser } from '@playwright/test';
import { config } from './config';
import { AUTH_FILE, logIn } from './session';
import { CustomWorld } from './world';

const browserTypes = { chromium, firefox, webkit };

let browser: Browser | undefined;
setDefaultTimeout(config.stepTimeout);

const serialFeatures = ['login-details.feature', 'employee-id.feature'];
const serialFeature = (uri: string) => serialFeatures.find((name) => uri.replace(/\\/g, '/').endsWith(name));

setParallelCanAssign((pickle, running) => {
    const feature = serialFeature(pickle.uri);
    return !feature || !running.some((other) => serialFeature(other.uri) === feature);
});

export function launchBrowser() {
    return browserTypes[config.browser].launch({ headless: config.headless });
}

export async function openContext(world: CustomWorld, loggedIn: boolean) {
    if (!browser) throw new Error('Browser was not started in BeforeAll.');
    const context = await browser.newContext({
        baseURL: config.baseUrl,
        viewport: { width: 1366, height: 768 },
        storageState: loggedIn ? AUTH_FILE : undefined
    });
    if (config.traceOnFailure) await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    page.setDefaultTimeout(config.actionTimeout);
    page.setDefaultNavigationTimeout(config.navigationTimeout);
    if (world.context) await world.context.close();
    world.context = context;
    world.initializePages(page);
}

export async function useOwnSession(world: CustomWorld) {
    const url = world.page.url();
    await openContext(world, false);
    await logIn(world.page);
    await world.page.goto(url);
}

BeforeAll({ timeout: 300_000 }, async function () {
    browser = await launchBrowser();
    for (let attempt = 1; ; attempt++) {
        const context = await browser.newContext({ baseURL: config.baseUrl });
        try {
            const page = await context.newPage();
            page.setDefaultTimeout(config.actionTimeout);
            page.setDefaultNavigationTimeout(config.navigationTimeout);
            await logIn(page);
            await context.storageState({ path: AUTH_FILE });
            return;
        } catch (error) {
            if (attempt === 3) throw error;
        } finally {
            await context.close();
        }
    }
});

Before(async function (this: CustomWorld, { pickle }) {
    await openContext(this, !/features[\\/]login[\\/]/.test(pickle.uri));
});

After(async function (this: CustomWorld, { pickle, result }) {
    // Chụp một ảnh cuối mỗi scenario để giảm tải so với chụp sau từng step.
    if (this.page && !this.page.isClosed()) {
        try {
            const screenshot = await this.page.screenshot({
                fullPage: false,
                scale: 'css',
                animations: 'disabled',
                timeout: 5_000
            });
            this.attach(screenshot, 'image/png');
        } catch (error) {
            console.warn('Could not capture final scenario screenshot:', (error as Error).message.split('\n')[0]);
        }

        if (result?.status === Status.FAILED) {
            this.attach('Failed at URL: ' + this.page.url(), 'text/plain');
        }
    }
    if (this.context && config.traceOnFailure) {
        const failed = result?.status === Status.FAILED;
        const name = pickle.name.replace(/[^\w-]+/g, '_').slice(0, 80);
        await this.context.tracing.stop(failed ? { path: `test-results/traces/${name}.zip` } : {});
    }
    if (this.context) await this.context.close();
});

AfterAll(async function () {
    if (browser) {
        await browser.close();
        browser = undefined;
    }
});
