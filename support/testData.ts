import { randomBytes } from 'node:crypto';

// Employee Id ngẫu nhiên 10 ký tự (giới hạn của field), dùng cho các test không kiểm tra Id gợi ý.
export function randomEmployeeId() {
    return 'T' + randomBytes(5).toString('hex').slice(0, 9).toUpperCase();
}

// Nhân viên test dùng riêng cho từng phần. Nếu bị xoá trên demo thì step mở Personal Details sẽ tạo lại.
export const testEmployees: Record<string, { firstName: string; lastName: string }> = {
    '56412': { firstName: 'Shii', lastName: 'Chan' },
    '56413': { firstName: 'Shii', lastName: 'Neko' },
    '56414': { firstName: 'Shii', lastName: 'Mori' },
    // Họ tên, Employee Id (ED_01-02, ED_20-51, ED_102-103).
    '56415': { firstName: 'Shii', lastName: 'Kumo' },
    // Nhân viên A có Employee Id "AB1234" cho ED_48, ED_49.
    'AB1234': { firstName: 'Shii', lastName: 'Aoi' }
};

export interface EmployeeListEmployee {
    firstName: string;
    lastName: string;
    employmentStatus?: string;
    jobTitle?: string;
    subUnit?: string;
    // Tên Supervisor như hiện trong ô gợi ý.
    supervisor?: string;
    past?: boolean;
}

// Nhân viên test của Employee List (Sprint 3), tạo bằng UI trước các scenario @employee-list-data và xoá khi chạy xong.
// Họ hiếm để tìm theo tên chỉ ra đúng một người. Senpai đứng trước Kouhai để có Supervisor trước khi gán.
export const employeeListEmployees: Record<string, EmployeeListEmployee> = {
    '12345': { firstName: 'Joseph', lastName: 'Evans' },
    '56420': { firstName: 'Shii', lastName: 'Hoshino', employmentStatus: 'Full-Time Permanent', jobTitle: 'Account Assistant', subUnit: 'Development' },
    '56421': { firstName: 'Shii', lastName: 'Yorukawa', past: true },
    '56422': { firstName: 'Shii', lastName: 'Senpai' },
    '56423': { firstName: 'Shii', lastName: 'Kouhai', supervisor: 'Shii Senpai', jobTitle: 'QA Engineer', subUnit: 'Quality Assurance' },
    '56424': { firstName: '2Shii', lastName: '2Kouhai', employmentStatus: 'Part-Time Contract', jobTitle: 'QA Engineer', subUnit: 'TechOps' },
    '56425': { firstName: 'Shii', lastName: 'JobChoice' },
    '56426': { firstName: 'Shii', lastName: 'JobTyping' },
    '56427': { firstName: 'Shii', lastName: 'UnitChoice', subUnit: 'Development' },
    '56428': { firstName: 'Shii', lastName: 'UnitTyping' },
    '56429': { firstName: 'Truong', lastName: 'Nhut' },
    '56430': { firstName: 'Delete', lastName: 'Employee' }
};
