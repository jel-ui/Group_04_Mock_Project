@addEmployee
Feature: Create Login Details

  Background:
    Given I am logged in and on the Add Employee page

  @ui @AE_043
  Scenario: AE_043 - Show the login fields after turning on Create Login Details
    When I turn on Create Login Details
    Then the form fields are shown:
      | Field            | Required |
      | Username         | yes      |
      | Status           | no       |
      | Password         | yes      |
      | Confirm Password | yes      |
    And the Status options "Enabled, Disabled" are shown
    And the password hint mentions "upper and lower case characters, symbols and numbers"

  @ui @AE_053
  Scenario: AE_053 - Select Status Enabled by default
    When I turn on Create Login Details
    Then the Status "Enabled" is selected

# ---------- Create Login Details ----------

  @login-details @positive
  Scenario Outline: <TC ID> - Create an employee account (<Case>)
    Given no user account uses Username "<Username>"
    Given I have an unused Employee Id
    When I enter employee details:
      | First Name | <First Name> |
      | Last Name  | <Last Name>  |
    And I enter login details:
      | Username         | <Username> |
      | Status           | <Status>   |
      | Password         | <Password> |
      | Confirm Password | <Password> |
    And I save the employee
    Then the employee profile shows the submitted details
    And the user "<Username>" has status "<Status>" in User Management

    @AE_054
    Examples:
      | TC ID  | Case            | First Name | Last Name | Username  | Status   | Password |
      | AE_054 | Status Enabled  | QALogin    | User      | qa_user01 | Enabled  | Qa@12345 |

    @AE_055
    Examples:
      | TC ID  | Case            | First Name | Last Name | Username  | Status   | Password |
      | AE_055 | Status Disabled | QADisabled | User      | qa_user02 | Disabled | Qa@12345 |

  @login-details @positive @boundary
  Scenario Outline: <TC ID> - Accept username length boundary (<Case>)
    Given no user account uses Username "<Username>"
    Given I have an unused Employee Id
    When I enter employee details:
      | First Name | <First Name> |
      | Last Name  | <Last Name>  |
    And I enter login details:
      | Username         | <Username> |
      | Status           | <Status>   |
      | Password         | <Password> |
      | Confirm Password | <Password> |
    And I save the employee
    Then the employee profile shows the submitted details
    And the user "<Username>" has status "<Status>" in User Management

    @AE_049
    Examples:
      | TC ID  | Case                          | First Name | Last Name | Username                                 | Status  | Password  |
      | AE_049 | Username has minimum 5 chars  | QAId100    | Tester    | AAAAA                                    | Enabled | Qa@123456 |

    @AE_051
    Examples:
      | TC ID  | Case                          | First Name | Last Name | Username                                 | Status  | Password  |
      | AE_051 | Username has exactly 40 chars | QAId100    | Tester    | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | Enabled | Qa@123456 |

  @login-details
  Scenario Outline: <TC ID> - Sign in with a <Status> employee account
    Given no user account uses Username "<Username>"
    Given I have an unused Employee Id
    When I enter employee details:
      | First Name | <First Name> |
      | Last Name  | <Last Name>  |
    And I enter login details:
      | Username         | <Username> |
      | Status           | <Status>   |
      | Password         | <Password> |
      | Confirm Password | <Password> |
    And I save the employee
    Then the employee profile shows the submitted details
    And the created employee account login result is "<Login Result>"

    @AE_056
    Examples:
      | TC ID  | First Name | Last Name | Username  | Status   | Password | Login Result     |
      | AE_056 | QALogin    | User      | qa_user01 | Enabled  | Qa@12345 | signed in        |

    @AE_057
    Examples:
      | TC ID  | First Name | Last Name | Username  | Status   | Password | Login Result     |
      | AE_057 | QADisabled | User      | qa_user02 | Disabled | Qa@12345 | Account disabled |

  @login-details @positive @AE_047
  Scenario: AE_047 - Verify the new username in User Management
    Given no user account uses Username "vuviet"
    Given I have an unused Employee Id
    When I enter employee details:
      | First Name | Vu   |
      | Last Name  | Viet |
    And I enter login details:
      | Username         | vuviet      |
      | Status           | Enabled     |
      | Password         | vuviet12345 |
      | Confirm Password | vuviet12345 |
    And I save the employee
    Then the employee profile shows the submitted details
    And the user "vuviet" has status "Enabled" in User Management
  @login-details @validation @AE_044
  Scenario: AE_044 - Show employee and Login Details errors at the same time
    When I enter employee details:
      | Last Name | User |
    And I turn on Create Login Details
    And I save the employee
    Then the fields "First Name, Username, Password" show the "Required" error
    And the "Confirm Password" field shows the "Passwords do not match" error
    And the employee form remains unsaved

  @login-details @validation @AE_045
  Scenario: AE_045 - Require Username, Password and Confirm Password when login is enabled
    When I enter employee details:
      | First Name | QALogin |
      | Last Name  | User    |
    And I turn on Create Login Details
    And I save the employee
    Then the fields "Username, Password" show the "Required" error
    And the "Confirm Password" field shows the "Passwords do not match" error
    And the employee form remains unsaved

  @login-details @validation @AE_048
  Scenario: AE_048 - Reject an already registered Username
    When I enter employee details:
      | First Name | QALogin |
      | Last Name  | User    |
    And I enter login details:
      | Username         | Admin    |
      | Status           | Enabled  |
      | Password         | Qa@12345 |
      | Confirm Password | Qa@12345 |
    And I save the employee
    Then the "Username" field shows the "Username already exists" error
    And the employee form remains unsaved

  @login-details @validation
  Scenario Outline: <TC ID> - Reject invalid Login Details (<Case>)
    Given no user account uses Username "<Username>"
    When I enter employee details:
      | First Name | QALogin |
      | Last Name  | User    |
    And I enter login details:
      | Username         | <Username>         |
      | Status           | Enabled            |
      | Password         | <Password>         |
      | Confirm Password | <Confirm Password> |
    And I save the employee
    Then the "<Error Field>" field shows the "<Message>" error
    And the employee form remains unsaved

    @AE_058
    Examples:
      | TC ID  | Case                             | Username  | Password  | Confirm Password | Error Field      | Message                                                |
      | AE_058 | Password has no number           | qa_auto11 | Qaaaaaaa@ | Qaaaaaaa@        | Password         | Your password must contain minimum 1 number            |

    @AE_059
    Examples:
      | TC ID  | Case                             | Username  | Password  | Confirm Password | Error Field      | Message                                                |
      | AE_059 | Password has no lowercase letter | qa_auto12 | 12345678  | 12345678         | Password         | Your password must contain minimum 1 lower-case letter |

    @AE_061
    Examples:
      | TC ID  | Case                             | Username  | Password  | Confirm Password | Error Field      | Message                                                |
      | AE_061 | Confirm Password does not match  | qa_auto13 | Qa@12345  | Qa@12346         | Confirm Password | Passwords do not match                                 |

  @login-details @validation @boundary
  Scenario Outline: <TC ID> - Reject a Login Details boundary value (<Case>)
    Given no user account uses Username "<Username>"
    When I enter employee details:
      | First Name | QALogin |
      | Last Name  | User    |
    And I enter login details:
      | Username         | <Username>         |
      | Status           | Enabled            |
      | Password         | <Password>         |
      | Confirm Password | <Confirm Password> |
    And I save the employee
    Then the "<Error Field>" field shows the "<Message>" error
    And the employee form remains unsaved

    @AE_050
    Examples:
      | TC ID  | Case                            | Username                                  | Password | Confirm Password | Error Field | Message                           |
      | AE_050 | Username has fewer than 5 chars | qa_1                                      | Qa@12345 | Qa@12345         | Username    | Should be at least 5 characters   |

    @AE_052
    Examples:
      | TC ID  | Case                            | Username                                  | Password | Confirm Password | Error Field | Message                           |
      | AE_052 | Username has more than 40 chars | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | Qa@12345 | Qa@12345         | Username    | Should not exceed 40 characters   |

    @AE_060
    Examples:
      | TC ID  | Case                            | Username                                  | Password | Confirm Password | Error Field | Message                           |
      | AE_060 | Password has fewer than 7 chars | qa_auto13b                                | Qa@1     | Qa@1             | Password    | Should have at least 7 characters |

  @login-details @validation @AE_046
  Scenario: AE_046 - Turning off Create Login Details prevents account creation
    Given no user account uses Username "qa_toggle_off04"
    Given I have an unused Employee Id
    When I enter employee details:
      | First Name | QAToggle |
      | Last Name  | Off      |
    And I turn on Create Login Details
    And I enter login details:
      | Username         | qa_toggle_off04 |
      | Status           | Enabled         |
      | Password         | Qa@12345        |
      | Confirm Password | Qa@12345        |
    When I turn off Create Login Details
    Then the Login Details fields are hidden
    When I save the employee
    Then the employee profile shows the submitted details
    And the user account "qa_toggle_off04" is absent in User Management
