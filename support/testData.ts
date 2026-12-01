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
