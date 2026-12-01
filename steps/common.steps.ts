import { After, Then, When } from '@cucumber/cucumber';
import { workerId } from '../support/testData';
import { CustomWorld } from '../support/world';
import { expect } from '@playwright/test';
import { PersonalDetailsPage } from '../pages/PersonalDetailsPage';

Then('the message {string} is shown/displayed', async function (this: CustomWorld, message: string) {
    await this.personalDetailsPage.expectToast(message);
});

Then('the {string} field shows the {string} error', async function (
    this: CustomWorld,
    label: string,
    message: string
) {
    // Chưa mở Personal Details thì đang ở form Add Employee (Sprint 1).
    if (!this.employeeId) return this.addEmployeePage.expectFieldError(label, message);
    await this.personalDetailsPage.expectFieldError(label, message);
});

Then('the {string} field has the value {string}', async function (this: CustomWorld, label: string, value: string) {
    value = workerId(value);
    if (!this.employeeId) return this.addEmployeePage.expectFieldValue(label, value);
    await this.personalDetailsPage.expectFieldValue(label, value);
});

// Ghi lại Employee Id gốc để After hook trả lại sau scenario,
// vì step mở Personal Details tìm nhân viên test theo Employee Id.
When('I change the Employee Id to {string}', async function (this: CustomWorld, employeeId: string) {
    employeeId = workerId(employeeId);
    if (!this.employeeId) {
        await this.addEmployeePage.employeeIdInput().fill(employeeId);
        if (this.employeeUnderTest) this.employeeUnderTest.employeeId = employeeId;
        return;
    }
    if (this.scenarioData['original-employee-id'] === undefined) {
        this.scenarioData['original-employee-id'] = this.currentEmployeeId();
        this.scenarioData['employee-url'] = this.page.url();
    }
    await this.personalDetailsPage.fillField('Employee Id', employeeId);
});

After(async function (this: CustomWorld) {
    const originalId = this.scenarioData['original-employee-id'];
    const url = this.scenarioData['employee-url'];
    if (originalId === undefined || !url || !this.context) return;

    // Dùng tab mới để ảnh chụp cuối scenario vẫn là màn hình lúc test kết thúc.
    const restorePage = await this.context.newPage();
    try {
        const personalDetails = new PersonalDetailsPage(restorePage);
        await restorePage.goto(url);
        // First Name bắt buộc nên có giá trị khi dữ liệu đã tải xong.
        await expect(personalDetails.input('First Name')).not.toHaveValue('', { timeout: 60_000 });
        if ((await personalDetails.input('Employee Id').inputValue()) !== originalId) {
            await personalDetails.fillField('Employee Id', originalId);
            await personalDetails.clickSave();
            await personalDetails.expectToast('Successfully Updated');
        }
    } catch (error) {
        this.attach(
            `Could not restore Employee Id "${originalId}": ${(error as Error).message.split('\n')[0]}`,
            'text/plain'
        );
    } finally {
        await restorePage.close();
    }
});
