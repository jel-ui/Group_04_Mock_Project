import { After, AfterAll } from '@cucumber/cucumber';
import { request, type APIRequestContext } from '@playwright/test';
import { config } from './config';
import { employeeListEmployees } from './testData';

const API = '/web/index.php/api/v2';

let session: Promise<APIRequestContext> | undefined;
const sharedEmployees = new Map<string, Promise<number>>();
const scenarioEmployees: number[] = [];

async function login() {
    const context = await request.newContext({ baseURL: config.baseUrl });
    const loginPage = await (await context.get('/web/index.php/auth/login')).text();
    const token = loginPage.match(/:token="&quot;([^&]+)&quot;"/)?.[1];
    if (!token) throw new Error('Could not read the login token for the API.');
    await context.post('/web/index.php/auth/validate', {
        form: { _token: token, username: config.username, password: config.password }
    });
    return context;
}

async function send(method: string, path: string, data?: object) {
    session ??= login();
    const current = session;
    const response = await (await current).fetch(API + path, { method, data });
    if (response.status() !== 401) return response;
    if (session === current) {
        session = login();
        current.then((context) => context.dispose()).catch(() => undefined);
    }
    return (await session).fetch(API + path, { method, data });
}

async function call(method: string, path: string, data?: object) {
    const response = await send(method, path, data);
    if (!response.ok()) throw new Error(`[API] ${method} ${path}: HTTP ${response.status()} ${(await response.text()).slice(0, 200)}`);
    return (await response.json()).data;
}

async function idOf(path: string, field: string, name: string) {
    const items: Record<string, unknown>[] = await call('GET', path);
    const item = items.find((entry) => entry[field] === name);
    if (!item) throw new Error(`[API] "${name}" was not found in ${path}.`);
    return item.id as number;
}

async function jobTitleId(title: string) {
    const titles: { id: number; title: string }[] = await call('GET', '/admin/job-titles?limit=0');
    return titles.find((item) => item.title === title)?.id ?? (await call('POST', '/admin/job-titles', { title })).id;
}

async function deleteEmployees(empNumbers: number[]) {
    if (empNumbers.length > 0) await call('DELETE', '/pim/employees', { ids: empNumbers });
}

export async function deleteEmployeeId(employeeId: string) {
    const found: { empNumber: number; employeeId: string }[] = await call(
        'GET',
        `/pim/employees?limit=50&includeEmployees=currentAndPast&employeeId=${encodeURIComponent(employeeId)}`
    );
    await deleteEmployees(found.filter((employee) => employee.employeeId === employeeId).map((employee) => employee.empNumber));
}

async function createEmployee(employeeId: string) {
    const employee = employeeListEmployees[employeeId];
    if (!employee) throw new Error(`Employee "${employeeId}" is not in employeeListEmployees (support/testData.ts).`);
    const supervisor = employee.supervisor ? await ensureEmployee(employee.supervisor) : undefined;

    await deleteEmployeeId(employeeId);
    const { empNumber } = await call('POST', '/pim/employees', {
        firstName: employee.firstName,
        middleName: '',
        lastName: employee.lastName,
        employeeId
    });

    if (employee.jobTitle || employee.employmentStatus || employee.subUnit) {
        await call('PUT', `/pim/employees/${empNumber}/job-details`, {
            jobTitleId: employee.jobTitle ? await jobTitleId(employee.jobTitle) : null,
            empStatusId: employee.employmentStatus ? await idOf('/admin/employment-statuses?limit=0', 'name', employee.employmentStatus) : null,
            subunitId: employee.subUnit ? await idOf('/admin/subunits', 'name', employee.subUnit) : null
        });
    }
    if (supervisor) {
        await call('POST', `/pim/employees/${empNumber}/supervisors`, { empNumber: supervisor, reportingMethodId: 1 });
    }
    if (employee.past) {
        await call('POST', `/pim/employees/${empNumber}/terminations`, {
            date: new Date().toISOString().slice(0, 10),
            terminationReasonId: await idOf('/pim/termination-reasons?limit=0', 'name', 'Other'),
            note: null
        });
    }
    return empNumber as number;
}

async function exists(empNumber: number) {
    return (await send('GET', `/pim/employees/${empNumber}`)).ok();
}

export async function ensureEmployee(employeeId: string): Promise<number> {
    const created = sharedEmployees.get(employeeId);
    if (created) {
        const empNumber = await created.catch(() => undefined);
        if (empNumber && (await exists(empNumber))) return empNumber;
        sharedEmployees.delete(employeeId);
    }
    const creating = createEmployee(employeeId);
    sharedEmployees.set(employeeId, creating);
    return creating;
}

export async function createScenarioEmployee(employeeId: string) {
    scenarioEmployees.push(await createEmployee(employeeId));
}

export function deleteAfterScenario(empNumber: number) {
    scenarioEmployees.push(empNumber);
}

After(async function () {
    if (scenarioEmployees.length === 0) return;
    try {
        await deleteEmployees(scenarioEmployees.splice(0));
    } catch (error) {
        console.warn('Could not delete the scenario employees:', (error as Error).message);
    }
});

AfterAll(async function () {
    if (!session) return;
    try {
        const created = await Promise.allSettled([...sharedEmployees.values()]);
        await deleteEmployees(created.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])));
    } catch (error) {
        console.warn('Could not delete the Employee List test data:', (error as Error).message);
    } finally {
        await (await session).dispose();
        session = undefined;
    }
});
