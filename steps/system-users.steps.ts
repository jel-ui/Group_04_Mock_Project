import { Then } from '@cucumber/cucumber';
import { CustomWorld } from '../support/world';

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
