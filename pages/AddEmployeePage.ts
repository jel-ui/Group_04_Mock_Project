import path from 'path';
import { expect, type Page } from '@playwright/test';
import { waitForPageLoad } from '../support/pageLoad';
import { openUrl } from '../support/session';
import { fieldBox } from './Form';

export class AddEmployeePage {
    constructor(private readonly page: Page) {}

    heading() {
        return this.page.getByRole('heading', { name: 'Add Employee' });
    }

    firstNameInput() {
        return this.page.getByRole('textbox', { name: 'First Name' });
    }

    middleNameInput() {
        return this.page.getByRole('textbox', { name: 'Middle Name' });
    }

    lastNameInput() {
        return this.page.getByRole('textbox', { name: 'Last Name' });
    }

    private fieldBox(label: string) {
        return fieldBox(this.page, label);
    }

    employeeIdInput() {
        return this.fieldBox('Employee Id').locator('input');
    }

    createLoginDetailsCheckbox() {
        return this.page.getByRole('checkbox');
    }

    createLoginDetailsSwitch() {
        return this.page.locator('label').filter({ has: this.createLoginDetailsCheckbox() });
    }

    usernameInput() {
        return this.fieldBox('Username').locator('input');
    }

    statusRadio(status: string) {
        return this.page.getByRole('radio', { name: status });
    }

    statusOption(status: string) {
        return this.page.locator('label').filter({ has: this.statusRadio(status) });
    }

    passwordInput() {
        return this.fieldBox('Password').locator('input');
    }

    confirmPasswordInput() {
        return this.fieldBox('Confirm Password').locator('input');
    }

    saveButton() {
        return this.page.getByRole('button', { name: 'Save' });
    }

    cancelButton() {
        return this.page.getByRole('button', { name: 'Cancel' });
    }

    successToast() {
        return this.page.getByText('Successfully Saved', { exact: true });
    }

    photoInput() {
        return this.page.locator('input[type="file"]');
    }

    private photoBox() {
        return this.page.locator('.oxd-input-group').filter({ has: this.photoInput() });
    }

    requiredMarker(fieldName: string) {
        if (this.isNameField(fieldName)) {
            return this.page.locator('.oxd-input-group')
                .filter({ has: this.page.getByRole('textbox', { name: fieldName }) })
                .last()
                .locator('.oxd-input-group__label-wrapper .oxd-input-field-required');
        }
        return this.fieldBox(fieldName).locator('.oxd-input-field-required');
    }

    fullNameRequiredMarker() {
        return this.page.locator('.oxd-input-field-required', { hasText: 'Employee Full Name' });
    }

    profileHeading(name: string) {
        return this.page.getByRole('heading', { name, exact: true });
    }

    private isNameField(fieldName: string) {
        return fieldName === 'First Name' || fieldName === 'Middle Name' || fieldName === 'Last Name';
    }

    fieldInput(fieldName: string) {
        if (this.isNameField(fieldName)) {
            return this.page.getByRole('textbox', { name: fieldName });
        }
        return this.fieldBox(fieldName).locator('input');
    }

    fieldError(fieldName: string) {
        if (this.isNameField(fieldName)) {
            return this.page.locator('.oxd-input-group')
                .filter({ has: this.page.getByRole('textbox', { name: fieldName }) })
                .last()
                .locator('.oxd-input-field-error-message');
        }
        return this.fieldBox(fieldName).locator('.oxd-input-field-error-message');
    }

    async open() {
        await openUrl(this.page, '/web/index.php/pim/addEmployee');
        await this.expectVisible();
    }

    async openUrl() {
        await this.page.goto('/web/index.php/pim/addEmployee');
    }

    async openFromPimMenu() {
        await this.page.getByRole('link', { name: 'Add Employee' }).click();
    }

    async getEmployeeId() {
        await expect(this.employeeIdInput()).not.toHaveValue('');
        return this.employeeIdInput().inputValue();
    }

    async turnOnCreateLoginDetails() {
        if (!(await this.createLoginDetailsCheckbox().isChecked())) {
            await this.createLoginDetailsSwitch().click();
        }
        await expect(this.usernameInput()).toBeVisible();
    }

    async turnOffCreateLoginDetails() {
        if (await this.createLoginDetailsCheckbox().isChecked()) {
            await this.createLoginDetailsSwitch().click();
        }
        await expect(this.usernameInput()).toBeHidden();
    }

    async selectStatus(status: string) {
        await this.statusOption(status).click();
        await expect(this.statusRadio(status)).toBeChecked();
    }

    async addEmployee(firstName: string, lastName: string, employeeId: string) {
        await this.firstNameInput().fill(firstName);
        await this.lastNameInput().fill(lastName);
        await this.employeeIdInput().fill(employeeId);
        await this.saveButton().click();
    }

    async uploadPhoto(fileName: string) {
        await this.photoInput().setInputFiles(path.join(process.cwd(), 'test-data', 'photos', fileName));
    }

    async enterEmployeeDetails(details: Record<string, string>) {
        if (details['First Name']) await this.firstNameInput().fill(details['First Name']);
        if (details['Middle Name']) await this.middleNameInput().fill(details['Middle Name']);
        if (details['Last Name']) await this.lastNameInput().fill(details['Last Name']);
        if (details['Employee Id']) await this.employeeIdInput().fill(details['Employee Id']);
    }

    async enterLoginDetails(details: Record<string, string>) {
        await this.turnOnCreateLoginDetails();
        await this.usernameInput().fill(details['Username']);
        if (details['Status']) await this.selectStatus(details['Status']);
        await this.passwordInput().fill(details['Password']);
        await this.confirmPasswordInput().fill(details['Confirm Password']);
    }

    async expectVisible() {
        await waitForPageLoad(this.page, /\/pim\/addEmployee$/, 'Add Employee');
        await expect(this.page).toHaveURL(/\/pim\/addEmployee$/, { timeout: 30000 });
        await expect(this.heading()).toBeVisible({ timeout: 30000 });
        await expect(this.firstNameInput()).toBeVisible();
    }

    async expectFieldError(fieldName: string, message: string) {
        await expect(this.fieldError(fieldName)).toHaveText(message, { timeout: 15000 });
        await expect(this.fieldInput(fieldName)).toHaveClass(/oxd-input--error/);
    }

    async expectFieldShown(fieldName: string) {
        const field = this.isNameField(fieldName) ? this.fieldInput(fieldName) : this.fieldBox(fieldName);
        await expect(field, `Field "${fieldName}" should be shown`).toBeVisible();
    }

    async expectRequiredMarker(fieldName: string, required: boolean) {
        if (!required) {
            await expect(this.requiredMarker(fieldName), `Field "${fieldName}" should not show "*"`).toHaveCount(0);
            return;
        }
        const domNote = this.isNameField(fieldName) && (await this.fullNameRequiredMarker().count()) > 0
            ? ' Actual DOM: "*" is only on the group label "Employee Full Name".'
            : '';
        await expect(this.requiredMarker(fieldName), `Field "${fieldName}" should show its own "*".${domNote}`).toHaveCount(1);
    }

    async expectFieldValue(fieldName: string, value: string) {
        await expect(this.fieldInput(fieldName)).toHaveValue(value, { timeout: 15000 });
    }

    async expectPhotoPickerShown() {
        await expect(this.photoBox().locator('img')).toBeVisible();
        await expect(this.photoBox().locator('.employee-image-action')).toBeVisible();
    }

    async expectPhotoPreviewState(state: string, fileName: string) {
        const image = this.photoBox().locator('img');
        await expect(image).toBeVisible();
        if (state === 'uploaded') {
            expect((await this.photoInput().inputValue()).endsWith(fileName)).toBe(true);
            await expect(image).not.toHaveAttribute('src', /default-photo\.png$/);
            return;
        }
        if (state === 'default') {
            await expect(this.photoInput()).toHaveValue('');
            await expect(image).toHaveAttribute('src', /\/images\/default-photo\.png(?:\?.*)?$/);
            return;
        }
        throw new Error(`Unknown photo preview state: ${state}`);
    }

    async expectSavedProfilePhotoShown() {
        await expect(this.page.locator('img.employee-image[src*="/pim/viewPhoto/empNumber/"]')).toBeVisible();
    }

    async expectCreateLoginDetailsOff() {
        await expect(this.createLoginDetailsSwitch()).toBeVisible();
        await expect(this.createLoginDetailsCheckbox()).not.toBeChecked();
        await expect(this.usernameInput()).toBeHidden();
    }

    async expectButtonShown(name: string) {
        await expect(this.page.getByRole('button', { name, exact: true })).toBeVisible();
    }

    async expectTextShown(text: string, exact = true) {
        await expect(this.page.getByText(text, { exact })).toBeVisible();
    }

    async expectStatusOptionShown(status: string) {
        await expect(this.statusOption(status)).toBeVisible();
    }

    async expectStatusSelected(status: string) {
        await expect(this.statusRadio(status)).toBeChecked();
    }

    async expectProfileHeading(name: string) {
        await this.expectSaved();
        await expect(this.profileHeading(name)).toBeVisible({ timeout: 45000 });
    }

    async expectPhotoError(message: string) {
        await expect(this.page.getByText(message, { exact: true })).toBeVisible();
    }

    async expectFormHidden() {
        await expect(this.heading()).toHaveCount(0);
        await expect(this.firstNameInput()).toHaveCount(0);
    }

    async expectNotSaved() {
        await expect(this.page).toHaveURL(/\/pim\/addEmployee$/);
        await expect(this.successToast()).toHaveCount(0);
    }

    async expectSuccessToast() {
        await expect(this.successToast()).toBeVisible();
    }

    async expectSaved() {
        await waitForPageLoad(this.page, /\/pim\/viewPersonalDetails\/empNumber\/\d+/, 'Personal Details (after Save)');
        await expect(this.page).toHaveURL(/\/pim\/viewPersonalDetails\/empNumber\/\d+/, { timeout: 60000 });
    }

    async expectSavedEmployee(firstName: string, middleName: string, lastName: string, employeeId: string) {
        await this.expectSaved();
        await expect(this.profileHeading(firstName + ' ' + lastName)).toBeVisible({ timeout: 45000 });
        await expect(this.firstNameInput()).toHaveValue(firstName, { timeout: 15000 });
        await expect(this.middleNameInput()).toHaveValue(middleName);
        await expect(this.lastNameInput()).toHaveValue(lastName);
        await expect(this.employeeIdInput()).toHaveValue(employeeId);
    }
}
