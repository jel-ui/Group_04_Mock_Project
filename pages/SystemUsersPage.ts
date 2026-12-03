import { expect, type Page } from '@playwright/test';
import { waitForPageLoad } from '../support/pageLoad';
import { openUrl } from '../support/session';

export class SystemUsersPage {
    constructor(private readonly page: Page) {}

    heading() {
        return this.page.getByRole('heading', { name: 'System Users' });
    }

    usernameFilterInput() {
        return this.page.locator('.oxd-input-group')
            .filter({ has: this.page.getByText('Username', { exact: true }) })
            .locator('input');
    }

    searchButton() {
        return this.page.getByRole('button', { name: 'Search' });
    }

    userRow(username: string) {
        return this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name: username, exact: true }) });
    }

    async open() {
        await openUrl(this.page, '/web/index.php/admin/viewSystemUsers');
        await waitForPageLoad(this.page, /\/admin\/viewSystemUsers$/, 'System Users');
        await expect(this.heading()).toBeVisible();
    }

    async searchByUsername(username: string) {
        await this.usernameFilterInput().fill(username);
        await this.searchButton().click();
    }

    async expectUserStatus(username: string, status: string) {
        const row = this.userRow(username);
        await expect(row).toHaveCount(1);
        await expect(row.getByRole('cell').nth(4)).toHaveText(status);
    }

    async expectUserAbsent(username: string) {
        await expect(this.userRow(username)).toHaveCount(0);
    }
}
