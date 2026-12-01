import { expect, type Page } from '@playwright/test';
import { PAGE_LOAD_TIMEOUT, waitForPageLoad } from '../support/pageLoad';
import { expectToast, fieldBox, selectOption } from './Form';

export class EmployeeJobPage {
    constructor(private readonly page: Page) {}

    private form() {
        return this.page.locator('.orangehrm-edit-employee-content form').first();
    }

    private dropdown(label: string) {
        return fieldBox(this.form(), label).locator('.oxd-select-text');
    }

    async open() {
        await this.page.locator('.orangehrm-tabs').getByRole('link', { name: 'Job', exact: true }).click();
        await waitForPageLoad(this.page, /\/pim\/viewJobDetails\/empNumber\/\d+$/, 'Job');
        await expect(this.page.getByRole('heading', { name: 'Job Details', exact: true })).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
        await expect(this.page.locator('.oxd-form-loader')).toHaveCount(0, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async setJobTitle(title: string) {
        await selectOption(this.page, this.dropdown('Job Title'), title);
        await this.saveChanges();
    }

    async setSubUnit(subUnit: string) {
        await selectOption(this.page, this.dropdown('Sub Unit'), subUnit);
        await this.saveChanges();
    }

    async typeInDropdown(label: string, key: string) {
        await this.dropdown(label).click();
        await this.page.keyboard.type(key.toLowerCase());
    }

    async expectSelectedValue(label: string, value: string) {
        await expect(this.dropdown(label)).toHaveText(value);
    }

    async saveChanges() {
        await this.form().getByRole('button', { name: 'Save' }).click();
        await expectToast(this.page, 'Successfully Updated');
    }

    async reload() {
        await this.page.reload();
        await waitForPageLoad(this.page, /\/pim\/viewJobDetails\/empNumber\/\d+$/, 'Job');
        await expect(this.page.getByRole('heading', { name: 'Job Details', exact: true })).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
        await expect(this.page.locator('.oxd-form-loader')).toHaveCount(0, { timeout: PAGE_LOAD_TIMEOUT });
    }
}
