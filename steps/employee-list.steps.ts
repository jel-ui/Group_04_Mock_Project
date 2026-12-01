import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { EmployeeListPage } from '../pages/EmployeeListPage';
import { config } from '../support/config';
import { openUrl } from '../support/session';
import { createScenarioEmployee, deleteAfterScenario, deleteEmployeeId, ensureEmployee } from '../support/pimApi';
import { PAGE_LOAD_TIMEOUT } from '../support/pageLoad';
import { CustomWorld } from '../support/world';

async function countFor(world: CustomWorld, include: string) {
    const page = await world.context.newPage();
    page.setDefaultTimeout(config.actionTimeout);
    try {
        const employeeList = new EmployeeListPage(page);
        await employeeList.openWithResults();
        await employeeList.selectFilterOption('Include', include);
        await employeeList.clickSearch();
        return await employeeList.recordsFoundCount();
    } finally {
        await page.close();
    }
}

async function resultNames(world: CustomWorld) {
    const firstNames = await world.employeeListPage.columnValues('First (& Middle) Name');
    const lastNames = await world.employeeListPage.columnValues('Last Name');
    return firstNames.map((firstName, index) => `${firstName} ${lastNames[index]}`.toLowerCase());
}

Given('I am logged in and on the Employee List page', async function (this: CustomWorld) {
    await this.employeeListPage.loadResults(async () => {
        await openUrl(this.page, '/web/index.php/pim/viewEmployeeList');
        await this.employeeListPage.expectVisible();
    });
});

Given('the test employee {string} exists', async function (employeeId: string) {
    await ensureEmployee(employeeId);
});

Given('a new test employee {string}', async function (employeeId: string) {
    await createScenarioEmployee(employeeId);
});

Given('no employee has the Employee Id {string}', async function (employeeId: string) {
    await deleteEmployeeId(employeeId);
});

When('I type {string} in the {string} filter', async function (this: CustomWorld, text: string, label: string) {
    await this.employeeListPage.typeInAutocomplete(label, text);
});

When('I type {string} in the {string} filter without selecting a suggestion', async function (
    this: CustomWorld,
    text: string,
    label: string
) {
    await this.employeeListPage.typeInAutocomplete(label, text);
    await this.employeeListPage.autocompleteSuggestions();
});

When('I choose {string} from the {string} suggestions after typing {string}', async function (
    this: CustomWorld,
    suggestion: string,
    label: string,
    typedText: string
) {
    await this.employeeListPage.chooseSuggestion(label, typedText, suggestion);
});

When('I enter {string} in the {string} filter', async function (this: CustomWorld, value: string, label: string) {
    await this.employeeListPage.filterInput(label).fill(value);
});

When('I fill {int} copies of {string} in the {string} filter', async function (
    this: CustomWorld,
    count: number,
    character: string,
    label: string
) {
    await this.employeeListPage.filterInput(label).fill(character.repeat(count));
});

When('I open the {string} filter dropdown', async function (this: CustomWorld, label: string) {
    await this.employeeListPage.openFilterDropdown(label);
});

When('I select {string} in the {string} filter', async function (this: CustomWorld, option: string, label: string) {
    await this.employeeListPage.selectFilterOption(label, option);
});

When('I click Search', async function (this: CustomWorld) {
    await this.employeeListPage.clickSearch();
});

When('I click Reset', async function (this: CustomWorld) {
    await this.employeeListPage.clickReset();
});

When('I press {string} in the {string} filter dropdown', async function (this: CustomWorld, key: string, label: string) {
    await this.employeeListPage.openFilterDropdown(label);
    await this.page.keyboard.type(key.toLowerCase());
});

Given('I note the current results', async function (this: CustomWorld) {
    const page = this.employeeListPage;
    this.notedResults = {
        records: (await page.recordsLabel().innerText()).trim(),
        ids: await page.columnValues('Id'),
        searchCount: page.watchResultRequests()
    };
});

When('I sort the {string} column in {string} order', async function (this: CustomWorld, column: string, direction: string) {
    if (direction !== 'Ascending' && direction !== 'Descending') throw new Error(`Unsupported sort direction: ${direction}`);
    await this.employeeListPage.clickSortColumn(column, direction);
});

When('I open employee {string} on the Job tab', async function (this: CustomWorld, employeeId: string) {
    await this.employeeListPage.openEmployeeEdit(employeeId);
    await this.personalDetailsPage.expectVisible(employeeId);
    await this.employeeJobPage.open();
});

When('I select {string} in the Job tab {string} dropdown', async function (this: CustomWorld, value: string, label: string) {
    if (label === 'Job Title') await this.employeeJobPage.setJobTitle(value);
    else if (label === 'Sub Unit') await this.employeeJobPage.setSubUnit(value);
    else throw new Error(`Unsupported Job tab dropdown: ${label}`);
});

When('I type {string} in the Job tab {string} dropdown without choosing an option', async function (
    this: CustomWorld,
    key: string,
    label: string
) {
    await this.employeeJobPage.typeInDropdown(label, key);
});

When('I save the Job tab changes and reload the page', async function (this: CustomWorld) {
    await this.employeeJobPage.saveChanges();
    await this.employeeJobPage.reload();
});

When('I reload the Job tab', async function (this: CustomWorld) {
    await this.employeeJobPage.reload();
});

When('I click Add and create an employee with first name {string} and last name {string}', async function (
    this: CustomWorld,
    firstName: string,
    lastName: string
) {
    await this.employeeListPage.addButton().click();
    await this.addEmployeePage.expectVisible();
    await this.addEmployeePage.firstNameInput().fill(firstName);
    await this.addEmployeePage.lastNameInput().fill(lastName);
    const created = this.page.waitForResponse(
        (response) => response.request().method() === 'POST' && /\/api\/v2\/pim\/employees$/.test(response.url()),
        { timeout: PAGE_LOAD_TIMEOUT }
    );
    await this.addEmployeePage.saveButton().click();
    deleteAfterScenario((await (await created).json()).data.empNumber);
});

When('I edit employee {string} to first name {string} and last name {string}', async function (
    this: CustomWorld,
    employeeId: string,
    firstName: string,
    lastName: string
) {
    await this.employeeListPage.openEmployeeEdit(employeeId);
    await this.personalDetailsPage.expectVisible(employeeId);
    await this.personalDetailsPage.fillField('First Name', firstName);
    await this.personalDetailsPage.fillField('Last Name', lastName);
    await this.personalDetailsPage.clickSave();
});

When('I delete employee {string} from the results', async function (this: CustomWorld, employeeId: string) {
    await this.employeeListPage.searchAllByEmployeeId(employeeId);
    const row = this.employeeListPage.rowsForEmployeeId(employeeId).first();
    await expect(row).toBeVisible();
    await this.employeeListPage.deleteButtonInRow(row).click();
    await this.employeeListPage.confirmDeleteButton().click();
});

Then('the Employee Information filter shows the fields:', async function (this: CustomWorld, table: DataTable) {
    await expect(this.employeeListPage.heading()).toBeVisible();
    for (const label of table.raw().flat()) {
        await expect(this.employeeListPage.filterLabel(label), `Filter "${label}" should be shown`).toBeVisible();
    }
});

Then('the Employee List layout is visible', async function (this: CustomWorld) {
    await this.employeeListPage.expectLayoutVisible();
});

Then('the {string} filter is an autocomplete field with placeholder {string}', async function (
    this: CustomWorld,
    label: string,
    placeholder: string
) {
    await expect(this.employeeListPage.autocompleteWrapper(label)).toBeVisible();
    await expect(this.employeeListPage.filterInput(label)).toHaveAttribute('placeholder', placeholder);
});

Then('the {string} filter is a dropdown showing {string}', async function (this: CustomWorld, label: string, value: string) {
    await expect(this.employeeListPage.filterSelect(label)).toHaveText(value);
});

Then('the {string} filter has the value {string}', async function (this: CustomWorld, label: string, value: string) {
    await expect(this.employeeListPage.filterInput(label)).toHaveValue(value);
});

Then('the {string} filter shows the name {string}', async function (this: CustomWorld, label: string, name: string) {
    await this.employeeListPage.expectAutocompleteValue(label, name);
});

Then('the {string} filter shows no validation error', async function (this: CustomWorld, label: string) {
    await expect(this.employeeListPage.validationError(label)).toHaveCount(0);
});

Then('the {string} filter shows the error {string}', async function (this: CustomWorld, label: string, message: string) {
    await expect(this.employeeListPage.validationError(label)).toHaveText(message);
});

Then('the {string} filter shows the error {string} with a red border', async function (
    this: CustomWorld,
    label: string,
    message: string
) {
    await expect(this.employeeListPage.validationError(label)).toHaveText(message);
    await expect(this.employeeListPage.autocompleteErrorBorder(label)).toBeVisible();
});

Then('the {string} suggestions include {string}', async function (this: CustomWorld, _label: string, suggestion: string) {
    expect(await this.employeeListPage.autocompleteSuggestions(suggestion)).toContain(suggestion);
});

Then('every {string} suggestion contains {string}', async function (this: CustomWorld, _label: string, text: string) {
    const suggestions = await this.employeeListPage.autocompleteSuggestions();
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.filter((suggestion) => !suggestion.toLowerCase().includes(text.toLowerCase()))).toEqual([]);
});

Then('the {string} suggestion list shows {string}', async function (this: CustomWorld, label: string, message: string) {
    await expect(this.employeeListPage.autocompleteWrapper(label).locator('.oxd-autocomplete-dropdown')).toContainText(message);
});

Then('the page displays the message {string}', async function (this: CustomWorld, message: string) {
    await expect(this.page.getByText(message, { exact: true }).first()).toBeVisible();
});

Then('the message {string} is displayed', async function (this: CustomWorld, message: string) {
    await expect(this.page.locator('.oxd-toast').filter({ hasText: message })).toBeVisible({ timeout: PAGE_LOAD_TIMEOUT });
});

Then('the employee save success message is displayed', async function (this: CustomWorld) {
    await this.addEmployeePage.expectSuccessToast();
});

Then('the dropdown options include:', async function (this: CustomWorld, table: DataTable) {
    await expect
        .poll(async () => (await this.employeeListPage.dropdownOptions().allInnerTexts()).map((text) => text.trim()))
        .toEqual(expect.arrayContaining(table.raw().flat()));
});

Then('the dropdown options are exactly:', async function (this: CustomWorld, table: DataTable) {
    await expect(this.employeeListPage.dropdownOptions()).toHaveText(table.raw().flat());
});

Then('the selected dropdown option is {string}', async function (this: CustomWorld, option: string) {
    await expect(this.employeeListPage.selectedDropdownOption()).toHaveText(option);
});

Then('the Job Title options are sorted alphabetically and can be scrolled', async function (this: CustomWorld) {
    const options = (await this.employeeListPage.dropdownOptions().allInnerTexts()).map((text) => text.trim());
    expect(options[0]).toBe('-- Select --');
    const titles = options.slice(1);
    expect(titles).toEqual([...titles].sort((left, right) => left.localeCompare(right)));
    const menu = this.page.locator('.oxd-select-dropdown');
    expect(await menu.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    await menu.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(this.employeeListPage.dropdownOptions().last()).toBeInViewport();
});

Then('the Sub Unit dropdown shows the hierarchy:', async function (this: CustomWorld, table: DataTable) {
    const rows = table.raw();
    await expect
        .poll(async () => (await this.employeeListPage.dropdownOptions().allInnerTexts()).map((name) => name.trim()))
        .toEqual(expect.arrayContaining(rows.map(([name]) => name)));
    const indentByLevel = new Map<number, number>();
    for (const [name, rawLevel] of rows) {
        const level = Number(rawLevel);
        const indent = await this.page
            .getByRole('option', { name, exact: true })
            .evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingLeft) || 0);
        const sameLevel = indentByLevel.get(level);
        if (sameLevel !== undefined) expect(indent, `${name} indentation`).toBe(sameLevel);
        const parent = indentByLevel.get(level - 1);
        if (parent !== undefined) expect(indent, `${name} should be indented below its parent`).toBeGreaterThan(parent);
        indentByLevel.set(level, indent);
    }
});

Then('the Records Found label shows {string}', async function (this: CustomWorld, text: string) {
    await expect(this.employeeListPage.recordsLabel()).toHaveText(text);
});

Then('the result list is not empty', async function (this: CustomWorld) {
    await expect(this.employeeListPage.resultRows().first()).toBeVisible();
});

Then('every result has a name containing {string}', async function (this: CustomWorld, text: string) {
    const names = await resultNames(this);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !name.includes(text.toLowerCase()))).toEqual([]);
});

Then('the results include a name containing {string}', async function (this: CustomWorld, text: string) {
    expect((await resultNames(this)).some((name) => name.includes(text.toLowerCase()))).toBe(true);
});

Then('every {string} in the results contains {string}', async function (this: CustomWorld, column: string, text: string) {
    const values = await this.employeeListPage.columnValues(column);
    expect(values.length).toBeGreaterThan(0);
    expect(values.filter((value) => !value.toLowerCase().includes(text.toLowerCase())), `${column} without "${text}"`).toEqual([]);
});

Then('every result has a {string} value in:', async function (this: CustomWorld, column: string, table: DataTable) {
    const allowed = table.raw().flat();
    const values = await this.employeeListPage.columnValues(column);
    expect(values.length).toBeGreaterThan(0);
    expect(values.filter((value) => !allowed.includes(value)), `Unexpected ${column} values`).toEqual([]);
});

Then('no result is marked {string}', async function (this: CustomWorld, marker: string) {
    await expect(this.employeeListPage.resultRows().first()).toBeVisible();
    await expect(this.employeeListPage.resultRows().filter({ hasText: marker })).toHaveCount(0);
});

Then('every result is marked {string}', async function (this: CustomWorld, marker: string) {
    await expect(this.employeeListPage.resultRows().first()).toBeVisible();
    await expect(this.employeeListPage.resultRows().filter({ hasNotText: marker })).toHaveCount(0);
});

Then('the Records Found count is greater than the number of {string} employees in PIM', async function (
    this: CustomWorld,
    include: string
) {
    const shown = await this.employeeListPage.recordsFoundCount();
    expect(shown).toBeGreaterThan(await countFor(this, include));
});

Then('the results are unchanged', async function (this: CustomWorld) {
    const noted = this.notedResults;
    if (!noted) throw new Error('The results were not noted before.');
    expect(noted.searchCount()).toBe(0);
    await expect(this.employeeListPage.recordsLabel()).toHaveText(noted.records);
    expect(await this.employeeListPage.columnValues('Id')).toEqual(noted.ids);
});

Then('the employee {string} is no longer in the results', async function (this: CustomWorld, employeeId: string) {
    await expect(this.employeeListPage.rowsForEmployeeId(employeeId)).toHaveCount(0);
});

Then('the Job tab {string} dropdown shows {string}', async function (this: CustomWorld, label: string, value: string) {
    await this.employeeJobPage.expectSelectedValue(label, value);
});

Then('the {string} column is sorted in {string} order', async function (this: CustomWorld, column: string, direction: string) {
    const keys = (await this.employeeListPage.columnTexts(column)).map((text) => {
        const key = /^\s/.test(text) ? '' : text.trim();
        return column === 'First (& Middle) Name' ? key.split(/\s+/)[0] : key;
    }).filter((key) => key === '' || /^[\p{L}\p{N}]/u.test(key));
    const sign = direction === 'Ascending' ? 1 : -1;
    const sortKey = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    const compare = (a: string, b: string) => (sortKey(a) > sortKey(b) ? 1 : sortKey(a) < sortKey(b) ? -1 : 0);
    const unsorted = keys.slice(1).flatMap((key, index) =>
        sign * compare(keys[index], key) > 0 ? [`"${keys[index]}" before "${key}"`] : []
    );
    expect(unsorted, `${column} should be sorted ${direction.toLowerCase()}`).toEqual([]);
});
