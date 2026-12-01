import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { openContext } from '../support/hooks';
import { openUrl } from '../support/session';
import { CustomWorld } from '../support/world';
import { deleteEmployeeId, deleteUsername, empNumberOf, ensureSimpleEmployee } from '../support/pimApi';
import { randomEmployeeId } from '../support/testData';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { config } from '../support/config';

Given('I am logged in and on the Add Employee page', async function (this: CustomWorld) {
    await openUrl(this.page, '/web/index.php/pim/addEmployee');
    await this.addEmployeePage.expectVisible();
});

When('I open PIM > Add Employee', async function (this: CustomWorld) {
    await this.dashboardPage.openPIM();
    await this.addEmployeePage.openFromPimMenu();
});

Then('the Add Employee page is visible', async function (this: CustomWorld) {
    await this.addEmployeePage.expectVisible();
});

// ---------- Tab PIM (AE_001) ----------

When('I open the PIM menu', async function (this: CustomWorld) {
    await this.dashboardPage.openPIM();
});

When('I open the PIM tab {string}', async function (this: CustomWorld, tabName: string) {
    await this.dashboardPage.openPimTab(tabName);
});

Then('the PIM tab {string} is selected and shows the {string} heading', async function (
    this: CustomWorld,
    tabName: string,
    heading: string
) {
    await this.dashboardPage.expectPimTabSelected(tabName, heading);
});

// ---------- Chưa đăng nhập (AE_065) ----------

When('I open the Add Employee page URL without signing in', async function (this: CustomWorld) {
    await openContext(this, false);
    await this.addEmployeePage.openUrl();
});

Then('the OrangeHRM login page is shown', async function (this: CustomWorld) {
    await expect(this.page).toHaveURL(/\/auth\/login$/);
    await this.loginPage.expectVisible();
});

Then('the Add Employee form is not shown', async function (this: CustomWorld) {
    await this.addEmployeePage.expectFormHidden();
});

When('I save the employee', async function (this: CustomWorld) {
    await this.addEmployeePage.saveButton().click();
});

Then('the employee profile shows the submitted details', async function (this: CustomWorld) {
    const employee = this.employeeUnderTest;
    if (!employee) throw new Error('Employee data was not captured before saving.');

    await this.addEmployeePage.expectSavedEmployee(
        employee.firstName,
        employee.middleName,
        employee.lastName,
        employee.employeeId
    );
});

Then('the employee form remains unsaved', async function (this: CustomWorld) {
    await this.addEmployeePage.expectNotSaved();
});

Then('the success toast is shown', async function (this: CustomWorld) {
    await this.addEmployeePage.expectSuccessToast();
});

// Sau khi dọn thì tải lại form để Employee Id gợi ý là mới nhất.
Given('no employee uses Employee Id {string}', async function (this: CustomWorld, employeeId: string) {
    await deleteEmployeeId(employeeId);
    await this.addEmployeePage.open();
});

Given('no user account uses Username {string}', async function (this: CustomWorld, username: string) {
    await deleteUsername(username);
});

Given('an employee with Employee Id {string} exists', async function (this: CustomWorld, employeeId: string) {
    await ensureSimpleEmployee(employeeId, 'QAAn', 'Nguyen');
    await this.addEmployeePage.open();
});

// Bảng dọc, giá trị cố định. Không có dòng Employee Id thì giữ Id hệ thống gợi ý.
When('I enter employee details:', async function (this: CustomWorld, table: DataTable) {
    const data = table.rowsHash();
    await this.addEmployeePage.enterEmployeeDetails(data);

    this.employeeUnderTest = {
        firstName: data['First Name'] || '',
        middleName: data['Middle Name'] || '',
        lastName: data['Last Name'] || '',
        employeeId: data['Employee Id'] || await this.addEmployeePage.getEmployeeId()
    };
});

// Dùng cho Scenario Outline validation: giá trị viết trong ngoặc kép để giữ được dấu cách.
// "" nghĩa là không nhập (Employee Id thì giữ Id gợi ý).
When('I enter First Name {string}, Last Name {string} and Employee Id {string}', async function (
    this: CustomWorld,
    firstName: string,
    lastName: string,
    employeeId: string
) {
    if (firstName) await this.addEmployeePage.firstNameInput().fill(firstName);
    if (lastName) await this.addEmployeePage.lastNameInput().fill(lastName);
    if (employeeId) await this.addEmployeePage.employeeIdInput().fill(employeeId);
});

When('I enter login details:', async function (this: CustomWorld, table: DataTable) {
    const data = table.rowsHash();
    await this.addEmployeePage.enterLoginDetails(data);
    this.createdLoginDetails = { username: data['Username'], password: data['Password'] };
});

When('I clear the Employee Id', async function (this: CustomWorld) {
    await this.addEmployeePage.employeeIdInput().fill('');
    if (this.employeeUnderTest) this.employeeUnderTest.employeeId = '';
});
When('I note the suggested Employee Id', async function (this: CustomWorld) {
    this.notedEmployeeId = await this.addEmployeePage.getEmployeeId();
});

When('I open the Add Employee page again', async function (this: CustomWorld) {
    await this.addEmployeePage.open();
});

When('I upload the profile photo {string}', async function (this: CustomWorld, fileName: string) {
    await this.addEmployeePage.uploadPhoto(fileName);
});

// fields: danh sách tên field cách nhau bằng dấu phẩy, ví dụ "First Name, Last Name".
Then('the fields {string} show the {string} error', async function (
    this: CustomWorld,
    fields: string,
    message: string
) {
    for (const fieldName of fields.split(',').map((field) => field.trim())) {
        await this.addEmployeePage.expectFieldError(fieldName, message);
    }
});

Then('the profile photo shows the {string} error', async function (this: CustomWorld, message: string) {
    await this.addEmployeePage.expectPhotoError(message);
});

Then('the suggested Employee Id is greater than the noted one', async function (this: CustomWorld) {
    if (!this.notedEmployeeId) throw new Error('The suggested Employee Id was not noted before saving.');

    const newEmployeeId = await this.addEmployeePage.getEmployeeId();
    expect(newEmployeeId).not.toBe(this.notedEmployeeId);
    expect(Number(newEmployeeId)).toBeGreaterThan(Number(this.notedEmployeeId));
});

// ---------- Employee Id duy nhất cho dữ liệu test ----------

Given('I have an unused Employee Id', async function (this: CustomWorld) {
    let employeeId = '';
    for (let attempt = 0; attempt < 3 && !employeeId; attempt++) {
        const candidate = randomEmployeeId();
        if ((await empNumberOf(candidate)) === undefined) employeeId = candidate;
    }
    if (!employeeId) throw new Error('Could not find an unused Employee Id after 3 attempts.');
    await this.addEmployeePage.employeeIdInput().fill(employeeId);
});

// ---------- Giao diện form (AE_002 - AE_064) ----------

// Bảng: | Field | Required |, Required là yes/no.
// Kiểm tra hết các dòng rồi mới báo lỗi, để báo cáo thấy đủ mọi field lệch với test case.
Then('the form fields are shown:', async function (this: CustomWorld, table: DataTable) {
    const rows = table.hashes();
    for (const row of rows) {
        await this.addEmployeePage.expectFieldShown(row['Field']);
    }

    const mismatches: string[] = [];
    for (const row of rows) {
        try {
            await this.addEmployeePage.expectRequiredMarker(row['Field'], row['Required'] === 'yes');
        } catch (error) {
            mismatches.push((error as Error).message.split('\n')[0]);
        }
    }
    if (mismatches.length > 0) throw new Error(mismatches.join('\n'));
});

Then('the fields {string} are visible', async function (this: CustomWorld, fields: string) {
    for (const fieldName of fields.split(',').map((field) => field.trim())) {
        await this.addEmployeePage.expectFieldShown(fieldName);
    }
});

Then('the profile photo picker is shown', async function (this: CustomWorld) {
    await this.addEmployeePage.expectPhotoPickerShown();
});

Then('the suggested Employee Id is filled in', async function (this: CustomWorld) {
    await this.addEmployeePage.getEmployeeId();
});

Then('Create Login Details is turned off', async function (this: CustomWorld) {
    await this.addEmployeePage.expectCreateLoginDetailsOff();
});

// names: danh sách cách nhau bằng dấu phẩy, ví dụ "Cancel, Save".
Then('the buttons {string} are shown', async function (this: CustomWorld, names: string) {
    for (const name of names.split(',').map((item) => item.trim())) {
        await this.addEmployeePage.expectButtonShown(name);
    }
});

Then('the text {string} is shown', async function (this: CustomWorld, text: string) {
    await this.addEmployeePage.expectTextShown(text);
});

When('I turn on Create Login Details', async function (this: CustomWorld) {
    await this.addEmployeePage.turnOnCreateLoginDetails();
});

Then('the Status options {string} are shown', async function (this: CustomWorld, options: string) {
    for (const status of options.split(',').map((item) => item.trim())) {
        await this.addEmployeePage.expectStatusOptionShown(status);
    }
});

Then('the Status {string} is selected', async function (this: CustomWorld, status: string) {
    await this.addEmployeePage.expectStatusSelected(status);
});

// Test case không ghi nguyên văn dòng gợi ý nên chỉ kiểm tra phần nội dung chính.
Then('the password hint mentions {string}', async function (this: CustomWorld, text: string) {
    await this.addEmployeePage.expectTextShown(text, false);
});

Then('the profile heading is {string}', async function (this: CustomWorld, name: string) {
    await this.addEmployeePage.expectProfileHeading(name);
});

When('I cancel the employee form', async function (this: CustomWorld) {
    await this.addEmployeePage.cancelButton().click();
});

When('I double-click Save', async function (this: CustomWorld) {
    await this.addEmployeePage.saveButton().dblclick({ delay: 50 });
});

Then('the Employee List has {int} record(s) for the employee under test', async function (
    this: CustomWorld,
    expectedCount: number
) {
    const employeeId = this.employeeUnderTest?.employeeId;
    if (!employeeId) throw new Error('Employee Id was not captured before checking the Employee List.');

    if (expectedCount === 0) {
        await this.employeeListPage.expectVisible();
    } else {
        await this.employeeListPage.open();
    }
    await this.employeeListPage.searchByEmployeeId(employeeId);
    await this.employeeListPage.expectEmployeeCount(employeeId, expectedCount);
});
Then('the employee is found in Employee List by Employee Name {string}', async function (this: CustomWorld, searchName: string) {
    const employee = this.employeeUnderTest;
    if (!employee) throw new Error('Employee details were not captured before checking the Employee List.');
    await this.employeeListPage.open();
    await this.employeeListPage.searchByEmployeeName(searchName);
    await this.employeeListPage.expectEmployeeVisibleByName(employee.firstName, employee.middleName, employee.lastName);
});

Then('the employee is absent from Employee List when searched by Employee Name {string}', async function (this: CustomWorld, searchName: string) {
    await this.employeeListPage.open();
    await this.employeeListPage.searchByEmployeeNameWithoutSelection(searchName);
    await this.employeeListPage.expectNoEmployeeNameMatch(searchName);
});

When('I turn off Create Login Details', async function (this: CustomWorld) {
    await this.addEmployeePage.turnOffCreateLoginDetails();
});

Then('the Login Details fields are hidden', async function (this: CustomWorld) {
    await this.addEmployeePage.expectCreateLoginDetailsOff();
});

Then('the created employee account login result is {string}', async function (
    this: CustomWorld,
    expectedResult: string
) {
    const credentials = this.createdLoginDetails;
    if (!credentials) throw new Error('Login details were not captured before account verification.');

    const browser = this.context.browser();
    if (!browser) throw new Error('Could not access the browser to verify the employee account.');

    const verificationContext = await browser.newContext({ baseURL: config.baseUrl });
    try {
        const page = await verificationContext.newPage();
        const loginPage = new LoginPage(page);
        await loginPage.open();
        await loginPage.login(credentials.username, credentials.password);

        if (expectedResult === 'signed in') {
            const dashboardPage = new DashboardPage(page);
            await dashboardPage.expectVisible();
            if (this.employeeUnderTest) {
                await dashboardPage.expectUserName(
                    `${this.employeeUnderTest.firstName} ${this.employeeUnderTest.lastName}`
                );
            }
            return;
        }
        if (expectedResult === 'not signed in') {
            await loginPage.expectBlocked();
            return;
        }
        await loginPage.expectErrorMessage(expectedResult);
        await expect(page).toHaveURL(/\/auth\/login$/);
    } finally {
        await verificationContext.close();
    }
});

Then('the user account {string} is absent in User Management', async function (
    this: CustomWorld,
    username: string
) {
    await this.systemUsersPage.open();
    await this.systemUsersPage.searchByUsername(username);
    await this.systemUsersPage.expectUserAbsent(username);
});

When('I upload a profile photo if provided {string}', async function (this: CustomWorld, fileName: string) {
    if (fileName !== 'NONE') await this.addEmployeePage.uploadPhoto(fileName);
});

Then('the profile photo preview is {string} for {string}', async function (this: CustomWorld, state: string, fileName: string) {
    await this.addEmployeePage.expectPhotoPreviewState(state, fileName);
});

Then('the saved employee photo is shown', async function (this: CustomWorld) {
    await this.addEmployeePage.expectSavedProfilePhotoShown();
});

// Kiểm tra Status của tài khoản ở Admin > User Management (AE_054, AE_055, AE_049).
Then('the user {string} has status {string} in User Management', async function (
    this: CustomWorld,
    username: string,
    status: string
) {
    await this.systemUsersPage.open();
    await this.systemUsersPage.searchByUsername(username);
    await this.systemUsersPage.expectUserStatus(username, status);
});
