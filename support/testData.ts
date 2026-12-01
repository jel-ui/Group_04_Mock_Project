import { randomBytes } from 'node:crypto';

// Employee Id ngẫu nhiên 10 ký tự (giới hạn của field), dùng cho các test không kiểm tra Id gợi ý.
export function randomEmployeeId() {
    return 'T' + randomBytes(5).toString('hex').slice(0, 9).toUpperCase();
}

export interface TestEmployee {
    firstName: string;
    lastName: string;
    employmentStatus?: string;
    jobTitle?: string;
    subUnit?: string;
    supervisor?: string;
    past?: boolean;
}

export const testEmployees: Record<string, TestEmployee> = {
    '56412': { firstName: 'Shii', lastName: 'Chan' },
    '56413': { firstName: 'Shii', lastName: 'Neko' },
    '56414': { firstName: 'Shii', lastName: 'Mori' },
    '56415': { firstName: 'Shii', lastName: 'Kumo' },
    'AB1234': { firstName: 'Shii', lastName: 'Aoi' },
    '56419': { firstName: 'Joseph', lastName: 'Evans', employmentStatus: 'Full-Time Permanent', jobTitle: 'Account Assistant', subUnit: 'Development' },
    '56420': { firstName: 'Shii', lastName: 'Kouhai', jobTitle: 'QA Engineer', subUnit: 'Quality Assurance', supervisor: '56419' },
    '56421': { firstName: 'Shii', lastName: 'Yorukawa', past: true },
    '56422': { firstName: 'Shii', lastName: 'Mochi' }
};

const workerIndex = Number(process.env.CUCUMBER_WORKER_ID ?? 0);
const workerIds = ['56412', '56413', '56414', '56415', 'AB1234'];

export function workerId(id: string) {
    const trimmed = id.trim();
    const key = trimmed.toUpperCase();
    if (workerIndex === 0 || !workerIds.includes(key)) return id;
    const shifted = key.startsWith('AB') ? 'AB' + (Number(key.slice(2)) + workerIndex) : String(Number(key) + 100 * workerIndex);
    return id.replace(trimmed, trimmed === key ? shifted : shifted.toLowerCase());
}

export function baseId(id: string) {
    return workerIds.find((key) => workerId(key) === id) ?? id;
}
