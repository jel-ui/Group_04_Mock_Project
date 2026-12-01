import path from 'path';
import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page } from '@playwright/test';
import { PAGE_LOAD_TIMEOUT, waitForPageLoad } from '../support/pageLoad';

export class PersonalAssetsPage {
    constructor(private readonly page: Page) {}

    // ---------- Profile picture ----------

    profilePictureEditor() {
        return this.page.getByRole('heading', { name: 'Change Profile Picture', exact: true });
    }

    profilePictureInput() {
        return this.page.locator('input[type="file"]');
    }


    async openProfilePictureEditor() {
        await this.page.locator('.orangehrm-edit-employee-image').click();
        await waitForPageLoad(
            this.page,
            /\/pim\/viewPhotograph\/empNumber\/\d+$/,
            'Change Profile Picture'
        );
        await expect(this.profilePictureEditor()).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async uploadProfilePicture(fileName: string) {
        await this.profilePictureInput().setInputFiles(
            path.join(process.cwd(), 'test-data', 'profile-pictures', fileName)
        );
    }

    async uploadTextFileWithJpgName() {
        const fileName = 'ED19_fake.jpg';
        const filePath = path.join(process.cwd(), 'test-data', 'profile-pictures', fileName);
        const buffer = await readFile(filePath);
        await this.profilePictureInput().setInputFiles({
            name: fileName,
            mimeType: 'text/plain',
            buffer
        });
    }

    async saveProfilePicture() {
        await this.page.getByRole('button', { name: 'Save', exact: true }).click();
    }

    async expectProfilePictureError(message: string) {
        await expect(this.page.getByText(message, { exact: true })).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectSavedProfilePictureAfterReload() {
        await this.page.reload();
        await waitForPageLoad(
            this.page,
            /\/pim\/viewPhotograph\/empNumber\/\d+$/,
            'Saved profile picture'
        );
        const image = this.page.locator('img.employee-image[src*="/pim/viewPhoto/empNumber/"]');
        await expect(image).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
        await expect(image).toHaveAttribute('src', /\/pim\/viewPhoto\/empNumber\/\d+/);
    }

    // ---------- Gender ----------

    private genderOption(label: string) {
        return this.page.locator('.oxd-radio-wrapper').filter({
            has: this.genderRadio(label)
        });
    }

    private genderRadio(label: string) {
        return this.page.getByRole('radio', { name: label, exact: true });
    }

    async selectGender(label: string) {
        await this.genderOption(label).click();
        await expect(this.genderRadio(label)).toBeChecked();
    }

    async expectGenderSelected(label: string) {
        await expect(this.genderRadio(label)).toBeChecked();
    }

    async expectGenderNotSelected(label: string) {
        await expect(this.genderRadio(label)).not.toBeChecked();
    }

    // ---------- Attachments ----------

    attachmentSection() {
        return this.page.locator('.orangehrm-attachment');
    }

    private attachmentRows() {
        return this.attachmentSection().locator('.oxd-table-card');
    }

    private rowsWithComment(comment: string) {
        return this.attachmentRows().filter({ hasText: comment });
    }

    private rowsWithFileName(fileName: string) {
        return this.attachmentRows().filter({ hasText: fileName });
    }

    private rowAction(comment: string, iconClass: string) {
        return this.rowsWithComment(comment)
            .locator('button.oxd-icon-button')
            .filter({ has: this.page.locator(`i.${iconClass}`) });
    }

    private addAttachmentHeading() {
        return this.attachmentSection().getByRole('heading', { name: 'Add Attachment', exact: true });
    }

    private attachmentForm() {
        return this.attachmentSection().locator('form.oxd-form');
    }

    private attachmentField(label: string) {
        return this.attachmentForm().locator('.oxd-input-group').filter({ hasText: label });
    }

    private attachmentFileInput() {
        return this.attachmentForm().locator('input[type="file"]');
    }

    private attachmentCommentInput() {
        return this.attachmentForm().getByPlaceholder('Type comment here');
    }

    async openAttachmentForm() {
        await this.attachmentSection().getByRole('button', { name: /Add/ }).click();
        await expect(this.addAttachmentHeading()).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    // Linux không biết MIME của .gitignore, gửi text/plain như trên Windows.
    async uploadAttachment(fileName: string) {
        const filePath = path.join(process.cwd(), 'test-data', 'attachments', fileName);
        if (!fileName.endsWith('.gitignore')) {
            await this.attachmentFileInput().setInputFiles(filePath);
            return;
        }
        await this.attachmentFileInput().setInputFiles({
            name: fileName,
            mimeType: 'text/plain',
            buffer: await readFile(filePath)
        });
    }

    async clickEditAttachment(comment: string) {
        await this.rowAction(comment, 'bi-pencil-fill').click();
        await expect(this.attachmentSection().getByRole('heading', { name: 'Edit Attachment', exact: true }))
            .toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async clickDeleteAttachment(comment: string) {
        await this.rowAction(comment, 'bi-trash').click();
        await this.expectAttachmentDeletionConfirmation();
    }

    async downloadAttachment(comment: string) {
        const [download] = await Promise.all([
            this.page.waitForEvent('download'),
            this.rowAction(comment, 'bi-download').click()
        ]);
        return download.suggestedFilename();
    }

    async enterAttachmentComment(comment: string) {
        await this.attachmentCommentInput().fill(comment);
        await expect(this.attachmentCommentInput()).toHaveValue(comment);
    }

    async enterEditedAttachmentComment(comment: string) {
        const input = this.attachmentCommentInput();
        await input.click();
        await input.press('Control+A');
        await input.pressSequentially(comment);
        await expect(input).toHaveValue(comment);
    }

    async enterAttachmentCommentWithLength(length: number) {
        await this.attachmentCommentInput().fill('A'.repeat(length));
    }

    async saveAttachment() {
        await this.attachmentForm().getByRole('button', { name: 'Save', exact: true }).click();
    }

    async cancelAttachmentForm() {
        await this.attachmentForm().getByRole('button', { name: 'Cancel', exact: true }).click();
    }

    async expectAttachmentFormError(fieldName: string, message: string) {
        await expect(
            this.attachmentField(fieldName).locator('.oxd-input-field-error-message')
        ).toHaveText(message, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectFileTypeOrSizeError(message: string) {
        await expect(this.page.getByText(message, { exact: true })).toBeVisible({
            timeout: PAGE_LOAD_TIMEOUT
        });
    }

    async expectAttachmentSaveMessage() {
        await expect(this.page.locator('.oxd-toast').filter({ hasText: 'Successfully Saved' }))
            .toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectAttachmentDeleteMessage() {
        await expect(this.page.locator('.oxd-toast').filter({ hasText: 'Successfully Deleted' }))
            .toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async hasAttachmentWithComment(comment: string) {
        return (await this.rowsWithComment(comment).count()) > 0;
    }

    async ensureNoAttachmentWithComment(comment: string) {
        await this.removeMatchingAttachmentRows(this.rowsWithComment(comment));
    }

    async ensureNoAttachmentWithFileName(fileName: string) {
        await this.removeMatchingAttachmentRows(this.rowsWithFileName(fileName));
    }

    private async removeMatchingAttachmentRows(matchingRows: Locator) {
        const count = await matchingRows.count();
        if (count === 0) return;

        for (let index = 0; index < count; index++) {
            await matchingRows.nth(index).locator('.oxd-checkbox-wrapper').click();
        }

        await this.clickDeleteSelected();
        await this.confirmAttachmentDeletion(true);
        await expect(matchingRows).toHaveCount(0, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async addAttachmentIfMissing(fileName: string, comment: string) {
        if (await this.hasAttachmentWithComment(comment)) return;

        await this.openAttachmentForm();
        await this.uploadAttachment(fileName);
        await this.enterAttachmentComment(comment);
        await this.saveAttachment();
        await expect(this.rowsWithComment(comment)).toHaveCount(1, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async attachmentCount() {
        await expect(this.attachmentSection().getByText(/Records? Found/)).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
        return this.attachmentRows().count();
    }

    async expectAttachmentWithComment(comment: string) {
        await expect(this.rowsWithComment(comment)).toHaveCount(1, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectNoAttachmentWithComment(comment: string) {
        await expect(this.rowsWithComment(comment)).toHaveCount(0, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectAttachmentFileName(comment: string, fileName: string) {
        await expect(this.rowsWithComment(comment)).toContainText(fileName, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async selectAttachmentWithComment(comment: string) {
        await this.rowsWithComment(comment).first().locator('.oxd-checkbox-wrapper').click();
    }

    async selectAllAttachments() {
        const rows = this.attachmentRows();
        const count = await rows.count();
        for (let index = 0; index < count; index++) {
            await rows.nth(index).locator('.oxd-checkbox-wrapper').click();
        }
    }

    async clickDeleteSelected() {
        await this.attachmentSection().getByRole('button', { name: /Delete Selected/ }).click();
    }

    attachmentDeletionDialog() {
        return this.page.locator('.oxd-dialog-container-default');
    }

    async expectAttachmentDeletionConfirmation() {
        await expect(this.attachmentDeletionDialog()).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async confirmAttachmentDeletion(confirm: boolean) {
        const buttonName = confirm ? /Yes, Delete/ : /No, Cancel/;
        await this.attachmentDeletionDialog().getByRole('button', { name: buttonName }).click();
        await expect(this.attachmentDeletionDialog()).toBeHidden({ timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectAttachmentListCount(count: number) {
        await expect(this.attachmentRows()).toHaveCount(count, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectNoAttachmentRows() {
        await expect(this.attachmentRows()).toHaveCount(0, { timeout: PAGE_LOAD_TIMEOUT });
    }

    async expectAttachmentFormClosed() {
        await expect(this.addAttachmentHeading()).toHaveCount(0);
    }

    async expectAttachmentSectionAvailable() {
        await expect(this.attachmentSection()).toBeVisible();
    }
}
