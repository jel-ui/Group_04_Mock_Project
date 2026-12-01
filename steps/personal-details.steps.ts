import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { workerId } from '../support/testData';
import { CustomWorld, ensureTestEmployee } from '../support/world';
import { expect, type Page } from '@playwright/test';
import path from 'node:path';
import { PersonalAssetsPage } from '../pages/PersonalAssetsPage';
import { addAttachmentIfMissing, deleteAttachments } from '../support/pimApi';
import { expectToast } from '../pages/Form';
import { config } from '../support/config';
import { LoginPage } from '../pages/LoginPage';
import { useOwnSession } from '../support/hooks';

Given('I am logged in and on the Personal Details page of employee {string}', async function (
    this: CustomWorld,
    employeeId: string
) {
    await this.openPersonalDetails(employeeId);
});

When('I save the personal details', async function (this: CustomWorld) {
    await this.personalDetailsPage.clickSave();
});

When('I reload the Personal Details page', async function (this: CustomWorld) {
    await this.personalDetailsPage.reload(this.currentEmployeeId());
});

Then('the personal details are not saved', async function (this: CustomWorld) {
    await this.personalDetailsPage.expectNoSuccessToast();
});

// ---------- Giao diện (ED_01, ED_02) ----------

Then('the Personal Details form shows the fields:', async function (this: CustomWorld, fields: DataTable) {
    for (const [label] of fields.raw()) {
        await this.personalDetailsPage.expectFieldDisplayed(label);
    }
});

Then('the {string} section is displayed', async function (this: CustomWorld, title: string) {
    await this.personalDetailsPage.expectSectionDisplayed(title);
});

Then('the Personal Details and Custom Fields sections each have a Save button', async function (this: CustomWorld) {
    await this.personalDetailsPage.expectSaveButtons();
});

// ED_02: hồ sơ mới tạo, Employee Id tự sinh theo timestamp (theo Phụ lục A của BA), tối đa 10 ký tự.
When('I add a new employee {string} {string} with a generated Employee Id', async function (
    this: CustomWorld,
    firstName: string,
    lastName: string
) {
    const employeeId = 'ED' + Date.now().toString().slice(-8);
    await this.addEmployeePage.open();
    await this.addEmployeePage.addEmployee(firstName, lastName, employeeId);
    await this.personalDetailsPage.expectVisible(employeeId);
    this.employeeId = employeeId;
    this.scenarioData['generated-employee-id'] = employeeId;
});

Then('the "Employee Id" field has the generated Employee Id', async function (this: CustomWorld) {
    await this.personalDetailsPage.expectFieldValue('Employee Id', this.scenarioData['generated-employee-id']);
});

// ---------- Họ tên ----------

Then('the employee name in the left column shows the First Name and Last Name', async function (this: CustomWorld) {
    await this.personalDetailsPage.expectEmployeeNameIsFirstAndLast();
});

// ---------- Employee Id ----------

Given('employee {string} exists', async function (otherEmployeeId: string) {
    await ensureTestEmployee(otherEmployeeId);
});

Then('the Employee Id {string} is kept after reloading the page', async function (this: CustomWorld, employeeId: string) {
    this.employeeId = workerId(employeeId);
    await this.personalDetailsPage.reload(this.employeeId);
});

// ---------- Save thất bại (ED_102) ----------

// Đưa dropdown về giá trị cần cho điều kiện trước; chỉ lưu khi đang khác.
Given('the {string} dropdown is saved as {string}', async function (this: CustomWorld, label: string, option: string) {
    const page = this.personalDetailsPage;
    if ((await page.dropdown(label).innerText()).trim() === option) return;
    await page.selectOption(label, option);
    await page.clickSave();
    await page.expectToast('Successfully Updated');
    await page.reload(this.currentEmployeeId());
});

// ---------- Other Id, Driver's License Number ----------

When('I enter {string} in the {string} field', async function (this: CustomWorld, value: string, label: string) {
    await this.personalDetailsPage.fillField(label, workerId(value));
});

When('I enter {int} {string} characters in the {string} field', async function (
    this: CustomWorld,
    count: number,
    character: string,
    label: string
) {
    await this.personalDetailsPage.fillField(label, character.repeat(count));
});

Then('the {string} field has {int} {string} characters', async function (
    this: CustomWorld,
    label: string,
    count: number,
    character: string
) {
    await this.personalDetailsPage.expectFieldValue(label, character.repeat(count));
});

// Nhân viên phụ (ED_58, ED_66): lưu giá trị cho nhân viên khác rồi quay lại nhân viên đang test.
Given('employee {string} has {string} saved as {string}', async function (
    this: CustomWorld,
    otherEmployeeId: string,
    value: string,
    label: string
) {
    const employeeId = this.currentEmployeeId();

    await this.openPersonalDetails(otherEmployeeId);
    await this.personalDetailsPage.fillField(label, workerId(value));
    await this.personalDetailsPage.clickSave();
    await this.personalDetailsPage.expectToast('Successfully Updated');

    await this.openPersonalDetails(employeeId);
});

// ---------- Ngày (License Expiry Date, Date of Birth) ----------

When('I enter the date {string} in the {string} field', async function (this: CustomWorld, date: string, label: string) {
    await this.personalDetailsPage.fillDate(label, date);
});

When('I enter the date {string} as typed in the {string} field', async function (
    this: CustomWorld,
    date: string,
    label: string
) {
    await this.personalDetailsPage.fillDateAsTyped(label, date);
});

When('I pick Today from the {string} calendar', async function (this: CustomWorld, label: string) {
    await this.personalDetailsPage.pickToday(label);
});

Then('the {string} field has the date {string}', async function (this: CustomWorld, label: string, date: string) {
    await this.personalDetailsPage.expectDateValue(label, date);
});

Then("the {string} field has today's date", async function (this: CustomWorld, label: string) {
    await this.personalDetailsPage.expectTodayValue(label);
});

Then('the {string} field shows the invalid date format error', async function (this: CustomWorld, label: string) {
    await this.personalDetailsPage.expectInvalidDateError(label);
});

// ---------- Nationality, Marital Status ----------

When('I select {string} in the {string} dropdown', async function (this: CustomWorld, option: string, label: string) {
    await this.personalDetailsPage.selectOption(label, option);
});

Then('the {string} dropdown shows {string}', async function (this: CustomWorld, label: string, option: string) {
    await this.personalDetailsPage.expectSelectedOption(label, option);
});

When('I type {string} in the {string} dropdown without selecting an option', async function (
    this: CustomWorld,
    letter: string,
    label: string
) {
    await this.personalDetailsPage.typeLetterInDropdown(label, letter);
});

Then('the option {string} is visible', async function (this: CustomWorld, option: string) {
    await this.personalDetailsPage.expectDropdownOptionVisible(option);
});
When('I type {string} in the {string} dropdown', async function (
    this: CustomWorld,
    letter: string,
    label: string
) {
    await this.personalDetailsPage.selectDropdownOptionByLetter(label, letter);
});

When('I press {string} twice in the {string} dropdown', async function (
    this: CustomWorld,
    letter: string,
    label: string
) {
    const selected = await this.personalDetailsPage.focusDropdownOptionsByLetter(label, letter, 2);
    this.scenarioData['keyboard-dropdown-selections'] = JSON.stringify(selected);
});

Then('the keyboard selection cycles through:', async function (this: CustomWorld, values: DataTable) {
    const saved = this.scenarioData['keyboard-dropdown-selections'];
    const actual = saved ? JSON.parse(saved) as string[] : undefined;
    const expected = values.raw().map(([value]) => value);
    if (!actual || JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`Expected keyboard selections ${expected.join(' -> ')}, received ${actual?.join(' -> ') ?? 'none'}.`);
    }
});

Then('the {string} option is unavailable in the {string} dropdown', async function (
    this: CustomWorld,
    option: string,
    label: string
) {
    await this.personalDetailsPage.expectDropdownOptionUnavailable(label, option);
});

When('I open the profile picture editor', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).openProfilePictureEditor();
});

When('I upload the profile picture {string}', async function (this: CustomWorld, fileName: string) {
    await new PersonalAssetsPage(this.page).uploadProfilePicture(fileName);
});

When('I upload the text file with a JPG filename', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).uploadTextFileWithJpgName();
});

When('I save the profile picture', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).saveProfilePicture();
});

Then('the profile picture shows the {string} error', async function (this: CustomWorld, message: string) {
    await new PersonalAssetsPage(this.page).expectProfilePictureError(message);
});

Then('the saved profile picture remains after reload', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).expectSavedProfilePictureAfterReload();
});

When('I select Gender {string}', async function (this: CustomWorld, gender: string) {
    await new PersonalAssetsPage(this.page).selectGender(gender);
});

Then('the Gender {string} option is selected', async function (this: CustomWorld, gender: string) {
    await new PersonalAssetsPage(this.page).expectGenderSelected(gender);
});

Then('the Gender {string} option is not selected', async function (this: CustomWorld, gender: string) {
    await new PersonalAssetsPage(this.page).expectGenderNotSelected(gender);
});

Given('there is no previous attachment with comment {string}', async function (
    this: CustomWorld,
    comment: string
) {
    if (await deleteAttachments(this.currentEmpNumber(), comment)) await this.personalDetailsPage.reload(this.currentEmployeeId());
    this.scenarioData['attachment-count-before'] = String(await new PersonalAssetsPage(this.page).attachmentCount());
});

Given('an attachment with comment {string} exists', async function (this: CustomWorld, comment: string) {
    const file = path.join(process.cwd(), 'test-data', 'attachments', 'File_Attachment.txt');
    if (await addAttachmentIfMissing(this.currentEmpNumber(), file, comment)) {
        await this.personalDetailsPage.reload(this.currentEmployeeId());
    }
});

Given('there is no previous attachment with file name {string}', async function (
    this: CustomWorld,
    fileName: string
) {
    if (await deleteAttachments(this.currentEmpNumber(), fileName)) await this.personalDetailsPage.reload(this.currentEmployeeId());
    this.scenarioData['attachment-count-before'] = String(await new PersonalAssetsPage(this.page).attachmentCount());
});

When('I open the Attachments form', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).openAttachmentForm();
});

When('I upload the attachment {string}', async function (this: CustomWorld, fileName: string) {
    await new PersonalAssetsPage(this.page).uploadAttachment(fileName);
});

When('I enter the attachment comment {string}', async function (this: CustomWorld, comment: string) {
    await new PersonalAssetsPage(this.page).enterAttachmentComment(comment);
});

When('I enter {int} characters as the attachment comment', async function (this: CustomWorld, length: number) {
    await new PersonalAssetsPage(this.page).enterAttachmentCommentWithLength(length);
});

When('I save the attachment', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).saveAttachment();
});

Then('the Attachments form shows the {string} error under {string}', async function (
    this: CustomWorld,
    message: string,
    fieldName: string
) {
    await new PersonalAssetsPage(this.page).expectAttachmentFormError(fieldName, message);
});

Then('the attachment with comment {string} is displayed', async function (this: CustomWorld, comment: string) {
    await new PersonalAssetsPage(this.page).expectAttachmentWithComment(comment);
});

Then('the attachment with comment {string} is not displayed', async function (this: CustomWorld, comment: string) {
    await new PersonalAssetsPage(this.page).expectNoAttachmentWithComment(comment);
});

When('I select all attachments', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).selectAllAttachments();
});

When('I click Delete Selected in Attachments', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).clickDeleteSelected();
});

Then('the attachment deletion confirmation is shown', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).expectAttachmentDeletionConfirmation();
});

When('I cancel the attachment deletion', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).confirmAttachmentDeletion(false);
});

When('I confirm the attachment deletion', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).confirmAttachmentDeletion(true);
});

Then('no attachment records are displayed', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).expectNoAttachmentRows();
});

When('I cancel the Attachments form', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).cancelAttachmentForm();
});

Then('the Attachments form is closed', async function (this: CustomWorld) {
    await new PersonalAssetsPage(this.page).expectAttachmentFormClosed();
});

Then('the attachment list has the same number of records as before adding', async function (this: CustomWorld) {
    const previousCount = Number(this.scenarioData['attachment-count-before']);
    await new PersonalAssetsPage(this.page).expectAttachmentListCount(previousCount);
});

When('I enter {int} spaces as the attachment comment', async function (this: CustomWorld, count: number) {
    await new PersonalAssetsPage(this.page).enterAttachmentComment(' '.repeat(count));
});

Then('the attachment save message is shown', async function (this: CustomWorld) {
    await expectToast(this.page, 'Successfully Saved');
});

Then('the attachment deletion message is shown', async function (this: CustomWorld) {
    await expectToast(this.page, 'Successfully Deleted');
});

Then('the attachment upload shows the {string} error', async function (this: CustomWorld, message: string) {
    await new PersonalAssetsPage(this.page).expectFileTypeOrSizeError(message);
});

When('I click Edit for the attachment with comment {string}', async function (this: CustomWorld, comment: string) {
    await new PersonalAssetsPage(this.page).clickEditAttachment(comment);
});

When('I replace the attachment file with {string}', async function (this: CustomWorld, fileName: string) {
    await new PersonalAssetsPage(this.page).uploadAttachment(fileName);
});

When('I click Delete for the attachment with comment {string}', async function (this: CustomWorld, comment: string) {
    await new PersonalAssetsPage(this.page).clickDeleteAttachment(comment);
});

When('I download the attachment with comment {string}', async function (this: CustomWorld, comment: string) {
    this.scenarioData['downloaded-attachment-name'] = await new PersonalAssetsPage(this.page).downloadAttachment(comment);
});

Then('the downloaded attachment has the file name {string}', async function (this: CustomWorld, fileName: string) {
    const actual = this.scenarioData['downloaded-attachment-name'];
    if (actual !== fileName) throw new Error(`Expected downloaded file "${fileName}", received "${actual}".`);
});

Then('the attachment with comment {string} has file name {string}', async function (
    this: CustomWorld,
    comment: string,
    fileName: string
) {
    await new PersonalAssetsPage(this.page).expectAttachmentFileName(comment, fileName);
});

When('I type the attachment comment {string} in the edit form', async function (
    this: CustomWorld,
    comment: string
) {
    await new PersonalAssetsPage(this.page).enterEditedAttachmentComment(comment);
});

async function logOut(page: Page) {
    await page.locator('.oxd-userdropdown-tab').click();
    await page.getByText('Logout', { exact: true }).click();
    await expect(page).toHaveURL(/\/auth\/login$/, { timeout: 60_000 });
}

function firstNameInput(page: Page) {
    // Locator này giống locator First Name đã dùng trong project Sprint 1.
    return page.getByRole('textbox', { name: 'First Name', exact: true });
}

When('I record the current First Name', async function (this: CustomWorld) {
    this.scenarioData['original-first-name'] = await firstNameInput(this.page).inputValue();
});

When('I change the First Name to {string}', async function (this: CustomWorld, value: string) {
    await firstNameInput(this.page).fill(value);
});

When('I leave Personal Details without saving and reopen employee {string}', async function (
    this: CustomWorld,
    employeeId: string
) {
    await this.openPersonalDetails(employeeId);
});

Then('the First Name still has its original saved value', async function (this: CustomWorld) {
    const originalValue = this.scenarioData['original-first-name'];
    if (originalValue === undefined) throw new Error('The original First Name was not recorded.');
    await expect(firstNameInput(this.page)).toHaveValue(originalValue);
});

When('I double click Save in Personal Details', async function (this: CustomWorld) {
    await this.personalDetailsPage.saveButton().dblclick({ delay: 40 });
});

Then('the First Name is {string}', async function (this: CustomWorld, value: string) {
    await expect(firstNameInput(this.page)).toHaveValue(value);
});

When('I open the Employee List', async function (this: CustomWorld) {
    await this.employeeListPage.open();
});

Then('there is exactly one employee with Employee Id {string}', async function (
    this: CustomWorld,
    employeeId: string
) {
    expect(await this.employeeListPage.countEmployeesWithId(workerId(employeeId))).toBe(1);
});

When('I log out from a second browser tab', async function (this: CustomWorld) {
    await useOwnSession(this);
    await this.personalDetailsPage.expectVisible(this.currentEmployeeId());
    const logoutPage = await this.context.newPage();
    logoutPage.setDefaultTimeout(30_000);
    logoutPage.setDefaultNavigationTimeout(60_000);
    await logoutPage.goto('/web/index.php/dashboard/index');
    await logOut(logoutPage);
    await logoutPage.close();
});

When('I log in again and reopen employee {string}', async function (this: CustomWorld, employeeId: string) {
    const loginPage = new LoginPage(this.page);
    await loginPage.open();
    await loginPage.login(config.username, config.password);
    // OrangeHRM may return to the originally requested Personal Details URL after login.
    // Navigate through Employee List directly instead of requiring Dashboard as the landing page.
    await this.openPersonalDetails(employeeId);
});

When('I log out from the current browser tab', async function (this: CustomWorld) {
    await useOwnSession(this);
    await this.personalDetailsPage.expectVisible(this.currentEmployeeId());
    await logOut(this.page);
});

When('I open the Personal Details URL for employee {string}', async function (
    this: CustomWorld,
    employeeId: string
) {
    await this.page.goto('/web/index.php/pim/viewPersonalDetails/empNumber/' + (this.empNumber ?? employeeId));
});

Then('the Login page is displayed instead of employee details', async function (this: CustomWorld) {
    await expect(this.page).toHaveURL(/\/auth\/login$/, { timeout: 60_000 });
    await this.loginPage.expectVisible();
    await expect(this.personalDetailsPage.heading()).toHaveCount(0);
    // The Login page correctly contains a login form; verify the employee form is absent instead.
    await expect(firstNameInput(this.page)).toHaveCount(0);
});
