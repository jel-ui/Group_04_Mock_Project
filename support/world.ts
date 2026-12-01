import { World, setWorldConstructor } from '@cucumber/cucumber';
import type { BrowserContext, Page } from '@playwright/test';
import { AddEmployeePage } from '../pages/AddEmployeePage';
import { DashboardPage } from '../pages/DashboardPage';
import { EmployeeListPage } from '../pages/EmployeeListPage';
import { EmployeeJobPage } from '../pages/EmployeeJobPage';
import { LoginPage } from '../pages/LoginPage';
import { PersonalDetailsPage } from '../pages/PersonalDetailsPage';
import { SystemUsersPage } from '../pages/SystemUsersPage';
import { ensureSimpleEmployee } from './pimApi';
import { baseId, testEmployees, workerId } from './testData';

export interface EmployeeRecord {
    firstName: string;
    middleName: string;
    lastName: string;
    employeeId: string;
}

export function ensureTestEmployee(employeeId: string) {
    const id = workerId(employeeId);
    const employee = testEmployees[baseId(id)] ?? { firstName: 'Shii', lastName: id };
    return ensureSimpleEmployee(id, employee.firstName, employee.lastName);
}

export class CustomWorld extends World {
    context!: BrowserContext;
    page!: Page;
    loginPage!: LoginPage;
    dashboardPage!: DashboardPage;
    addEmployeePage!: AddEmployeePage;
    employeeListPage!: EmployeeListPage;
    employeeJobPage!: EmployeeJobPage;
    systemUsersPage!: SystemUsersPage;
    // Bảng kết quả được ghi lại để kiểm tra không đổi (EL_16, EL_22, EL_24).
    notedResults?: { records: string; ids: string[]; searchCount: () => number };
    employeeUnderTest?: EmployeeRecord;
    createdLoginDetails?: { username: string; password: string };
    // Employee Id gợi ý được ghi lại trước khi lưu (AE_034).
    notedEmployeeId?: string;
    personalDetailsPage!: PersonalDetailsPage;
    scenarioData: Record<string, string> = {};
    // Employee Id của nhân viên đang mở Personal Details.
    employeeId?: string;
    empNumber?: number;

    initializePages(page: Page) {
        this.page = page;
        this.loginPage = new LoginPage(page);
        this.dashboardPage = new DashboardPage(page);
        this.addEmployeePage = new AddEmployeePage(page);
        this.employeeListPage = new EmployeeListPage(page);
        this.employeeJobPage = new EmployeeJobPage(page);
        this.systemUsersPage = new SystemUsersPage(page);
        this.personalDetailsPage = new PersonalDetailsPage(page);
    }

    async openPersonalDetails(baseEmployeeId: string) {
        const employeeId = workerId(baseEmployeeId);
        const empNumber = await ensureTestEmployee(employeeId);
        await this.personalDetailsPage.open(empNumber, employeeId);
        this.employeeId = employeeId;
        this.empNumber = empNumber;
    }

    currentEmployeeId() {
        if (!this.employeeId) throw new Error('Personal Details page of an employee was not opened.');
        return this.employeeId;
    }

    currentEmpNumber() {
        if (!this.empNumber) throw new Error('Personal Details page of an employee was not opened.');
        return this.empNumber;
    }
}

setWorldConstructor(CustomWorld);
