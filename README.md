# OrangeHRM Automation

Framework kiểm thử UI cho OrangeHRM dùng Cucumber (Gherkin) + Playwright + TypeScript.

- Sprint 1: đăng nhập và màn **PIM > Add Employee**.
- Sprint 2: màn **PIM > Employee > Personal Details**.
- Sprint 3: màn **PIM > Employee List**.

## Cấu trúc

- features/: Gherkin chia theo màn hình.
  - `login/`: đăng nhập.
  - `add-employee/`: `add-employee-form`, `employee-id`, `login-details`, `profile-photo`, `employee-navigation`.
  - `personal-details/`: `personal-details` (nhóm bằng `Rule`), `profile-picture`.
  - `employee-list/`: `employee-list`.
- steps/: step definitions (`*.steps.ts`).
  - `login.steps.ts`: các bước đăng nhập.
  - `employee.steps.ts`, `add-employee.steps.ts`, `login-details.steps.ts`, `profile-photo.steps.ts`, `employee-navigation.steps.ts`, `system-users.steps.ts`: Add Employee.
  - `personal-details.steps.ts`, `name-employee-id.steps.ts`, `other-details.steps.ts`, `personal-assets.steps.ts`, `employee-state.steps.ts`: Personal Details.
  - `employee-list.steps.ts`: Employee List.
  - Các step có ở cả hai màn (`the "..." field shows the "..." error`, `the "..." field has the value "..."`, `I change the Employee Id to "..."`) chỉ định nghĩa một lần: đã mở Personal Details thì kiểm tra trên Personal Details, chưa thì trên form Add Employee.
- pages/: Page Objects (`LoginPage`, `DashboardPage`, `EmployeeListPage`, `AddEmployeePage`, `SystemUsersPage`, `PersonalDetailsPage`, `PersonalAssetsPage`, `EmployeeJobPage`).
- support/
  - `config.ts`: đọc URL, browser, headless, tài khoản từ biến môi trường.
  - `world.ts`: CustomWorld, khởi tạo các Page Object, mở Personal Details theo Employee Id.
  - `hooks.ts`: mở/đóng browser, đăng nhập một lần rồi dùng lại phiên (`test-results/auth.json`), chụp ảnh cuối mỗi scenario, ghi Test Case ID (`AE_...`, `ED_...`) vào report.
  - `session.ts`: đăng nhập bằng UI, mở trang theo URL (bị đẩy về Login thì đăng nhập lại).
  - `pageLoad.ts`: chờ trang load xong trước khi kiểm tra.
  - `testData.ts`: Employee Id ngẫu nhiên và nhân viên test của Personal Details, Employee List.
  - `pimApi.ts`: chuẩn bị và dọn dữ liệu test bằng API (nhân viên, tài khoản, file đính kèm).
- test-data/: `photos/` (Add Employee), `attachments/` và `profile-pictures/` (Personal Details).
- test-results/: báo cáo HTML sau khi chạy.

## Cài đặt

    npm install
    npx playwright install chromium

Tạo file `.env` từ mẫu rồi điền tài khoản:

    copy .env.example .env

| Biến | Ý nghĩa | Mặc định |
| --- | --- | --- |
| BASE_URL | URL OrangeHRM | https://opensource-demo.orangehrmlive.com |
| ORANGEHRM_USERNAME | Tài khoản đăng nhập | (bắt buộc) |
| ORANGEHRM_PASSWORD | Mật khẩu | (bắt buộc) |
| BROWSER | chromium / firefox / webkit | chromium |
| HEADLESS | true = chạy ẩn, false = mở trình duyệt | false (true trên CI) |
| FEATURES | Chỉ chạy các file feature này, ví dụ `features/login/**/*.feature` | tất cả |
| STEP_TIMEOUT, ACTION_TIMEOUT, NAVIGATION_TIMEOUT, PAGE_LOAD_TIMEOUT | Thời gian chờ (ms) | 120000, 30000, 60000, 60000 |
| TRACE_ON_FAILURE | true = lưu trace của scenario fail vào `test-results/traces` | false (true trên CI) |

## Quản lý thông tin đăng nhập

- Tài khoản **không** được viết trong code hay file .feature; chỉ đọc qua `config.username` / `config.password`.
- File `.env` đã nằm trong `.gitignore`, không bao giờ commit lên GitHub.
- Trên GitHub Actions: vào **Settings > Secrets and variables > Actions**, tạo 2 secret
  `ORANGEHRM_USERNAME` và `ORANGEHRM_PASSWORD`.
- Nếu thiếu biến, test báo lỗi rõ ràng: `Thiếu biến môi trường ...`.

## Chạy kiểm thử

    npm test                        # chạy tất cả
    npm run test:smoke              # chỉ các scenario @smoke
    npm run test:login              # đăng nhập
    npm run test:add-employee       # màn Add Employee
    npm run test:personal-details   # màn Personal Details
    npm run test:employee-list      # màn Employee List
    npm run test:dry                # kiểm tra step đã được định nghĩa đủ, không mở browser
    npm run typecheck               # kiểm tra lỗi TypeScript

Chạy theo tag hoặc theo ID:

    npx cucumber-js --tags "@license-expiry and @validation"
    npx cucumber-js --tags "@ED_71"

Scenario gắn `@known-defect` (lỗi của site, hiện là ED_47) không chạy mặc định. Mỗi scenario fail được chạy lại 1 lần.

    npx cucumber-js -p known-defect

Mở báo cáo sau khi chạy:

    start .\test-results\cucumber-report.html

Xem trace của scenario fail:

    npx playwright show-trace test-results\traces\<tên scenario>.zip

Trên GitHub Actions, 4 màn hình login, add-employee, personal-details, employee-list chạy song song ở 4 job. Mỗi job có artifact `cucumber-report-<màn hình>` gồm báo cáo HTML và trace.

## Trang tổng hợp các lượt chạy

Sau mỗi lượt chạy trên `main` hoặc chạy tay, job `report` cập nhật trang https://jel-ui.github.io/Group_04_Mock_Project/ (nhánh `gh-pages`):

- Danh sách 30 lượt chạy gần nhất: tên, phạm vi, ngày giờ (GMT+7), kết quả, thời gian chạy, link report từng màn hình.
- Trang chi tiết từng lượt: số liệu, kết quả theo màn hình, scenario fail kèm lỗi, ảnh chụp và trace (mở bằng Trace Viewer, chỉ giữ cho 10 lượt gần nhất).

Chạy tay: tab **Actions > Cucumber and Playwright Tests > Run workflow**, nhập tên lượt chạy và chọn màn hình.

Cài đặt một lần (admin repo):

1. **Settings > Actions > General > Workflow permissions**: chọn **Read and write permissions**.
2. Chạy workflow một lần để tạo nhánh `gh-pages`.
3. **Settings > Pages**: Source **Deploy from a branch**, Branch `gh-pages`, thư mục `/ (root)`.

Dựng thử trang trên máy từ các thư mục `artifacts/cucumber-report-<màn hình>/`:

    $env:RUN_NUMBER=1; npm run report

Before hook ghi Test Case ID vào report HTML: Scenario thường lấy ID từ tag (`@AE_...`, `@ED_...`, `@EL_...`), còn Scenario Outline lấy ID từ tên scenario đã nội suy.

## Sprint 1: Add Employee

Các trường hợp có cùng luồng được gom bằng `Scenario Outline` và một bảng `Examples`. Mỗi dòng có cột `TC ID`; Cucumber chạy từng dòng thành một scenario riêng, ID được đưa vào tên scenario và report. Các Scenario thường vẫn giữ tag ID.

| Nhóm | File | ID hiện theo Excel |
| --- | --- | --- |
| Form, tên và hiển thị hồ sơ | `add-employee/add-employee-form.feature` | AE_002, AE_017, AE_019–AE_032, AE_039–AE_040, AE_064 |
| Employee Id | `add-employee/employee-id.feature` | AE_033–AE_036, AE_038, AE_041–AE_042 |
| Login Details | `add-employee/login-details.feature` | AE_043–AE_061 |
| Ảnh đại diện | `add-employee/profile-photo.feature` | AE_003–AE_016 |
| Điều hướng và Employee List | `add-employee/employee-navigation.feature` | AE_001, AE_018, AE_037, AE_062–AE_063 |
| Chưa đăng nhập mở Add Employee | `login/login.feature` | AE_065 |

Dữ liệu test cố định lấy theo test case. Để chạy lại nhiều lần trên demo dùng chung, scenario nào tạo Employee Id hoặc Username cố định sẽ dọn trước bằng step `Given no employee uses Employee Id "..."` / `Given no user account uses Username "..."` (xoá bản ghi trùng bằng API). Ảnh và file mẫu dùng cho các case upload nằm trong `test-data/photos/`.

Test case không ghi Employee Id thì giữ Id gợi ý, nhưng trước khi nhập sẽ chạy `Given the suggested Employee Id is not used yet`: nếu Id gợi ý đã có người dùng thì tải lại form lấy Id mới (tối đa 3 lần).

Chạy toàn bộ Add Employee:

    npm run test:add-employee

Chạy theo nhóm (chỉ trong Add Employee):

    npm run test:validation
    npm run test:employee-id
    npm run test:login-details
    npm run test:photo
    npm run test:ui
    npm run test:positive
    npm run test:boundary

Mỗi dòng `Examples` có tag ID riêng, nên lọc được như scenario thường:

    npx cucumber-js --tags "@AE_021"

## Sprint 2: Personal Details

| Feature | Phạm vi |
| --- | --- |
| `personal-details/personal-details.feature` | Personal Details: ED_001–ED_002 và ED_020–ED_136 |
| `personal-details/profile-picture.feature` | Ảnh đại diện: ED_003–ED_019 |

Trong `personal-details.feature`, các khu vực được nhóm bằng `Rule`: Employee Name/Id, Other Id, License, Nationality/Marital Status, Date of Birth, Gender/Attachments và trạng thái lưu/truy cập.

Tag `@personalDetails` lọc toàn bộ testcase của màn này; có thể lọc theo tag chức năng như `@license-expiry`, `@nationality`, `@date-of-birth`, `@attachments`, hoặc theo ID như `@ED_131`. Ảnh đại diện lọc bằng `@profile-picture`.

- Mỗi `Rule` bắt đầu bằng `Given I am logged in and on the Personal Details page of employee "..."` với nhân viên test `56412`, `56414` hoặc `56415` (khai báo trong `support/testData.ts`). Nhân viên bị xoá trên demo sẽ được tạo lại.
- ED_02 tạo nhân viên mới với Employee Id tự sinh.
- ED_58 và ED_66 cần dữ liệu của nhân viên phụ để kiểm tra giá trị định danh trùng.
- Data ngày trong feature theo định dạng testcase `yyyy-dd-mm`; `PersonalDetailsPage` đổi sang định dạng đang cấu hình trên OrangeHRM khi nhập và kiểm tra.

## Sprint 3: Employee List

| Feature | Phạm vi |
| --- | --- |
| `employee-list/employee-list.feature` | Employee List, EL_001–EL_064 theo workbook Sprint 3 mới nhất |

Tag `@employeeList` chạy toàn bộ testcase màn Employee List. Trong feature chỉ dùng thêm `@positive`, `@boundary` và `@known-defect` (EL_047).

- Scenario cần dữ liệu có bước `Given the test employee "..." exists` (tạo một lần cho cả lượt chạy) hoặc `Given a new test employee "..."` (tạo mới cho riêng scenario, xoá sau scenario). Dữ liệu tạo bằng API, phần cần kiểm tra vẫn thao tác trên giao diện.
- Nhân viên test khai báo trong `support/testData.ts`: `56419` Joseph Evans (Full-Time Permanent, Account Assistant, Development), `56420` Shii Kouhai (QA Engineer, Quality Assurance, Supervisor là Joseph Evans), `56421` Shii Yorukawa (đã nghỉ việc), `56422` Shii Mochi (dùng cho sửa Job tab, sửa và xoá nhân viên).
- EL_014, EL_020: demo dùng chung luôn có người dùng Freelance hoặc đã nghỉ việc nên lọc thêm Employee Id `56419`, kết quả phải là No Records Found.
- EL_029: để trống Supervisor Name là nhập dấu cách, danh sách gợi ý hiện No Records Found.
- EL_011 (2 triệu ký tự) không tự động hoá.
- EL_048 tạo Truong Nhut bằng UI, xoá bằng API ngay sau scenario.
- EL_051–EL_064 kiểm tra thứ tự sắp xếp trên trang đầu của kết quả.
- Workbook có một khác biệt phạm vi: các case EL_038–EL_039 và EL_044–EL_045 yêu cầu sửa Job tab, EL_048 yêu cầu Add Employee; BA Sprint 3 ghi các thao tác này ngoài phạm vi. Project đang theo các testcase Automatable trong workbook mới nhất.
