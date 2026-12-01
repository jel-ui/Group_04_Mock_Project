@employeeList
Feature: Employee List

  Background:
    Given I am logged in and on the Employee List page

  Scenario: EL_001 - Display Employee List filters and table layout
    Then the Employee Information filter shows the fields:
      | Employee Name     |
      | Employee Id       |
      | Employment Status |
      | Include           |
      | Supervisor Name   |
      | Job Title         |
      | Sub Unit          |
    And the "Employee Name" filter is an autocomplete field with placeholder "Type for hints..."
    And the "Supervisor Name" filter is an autocomplete field with placeholder "Type for hints..."
    And the Employee List layout is visible

  @positive
  Scenario: EL_002 - Show Employee Name suggestions matching typed text
    Given the test employee "12345" exists
    When I type "Jo" in the "Employee Name" filter
    Then the "Employee Name" suggestions include "Joseph Evans"
    And every "Employee Name" suggestion contains "Jo"

  @positive
  Scenario: EL_003 - Search for an Employee Name selected from suggestions
    Given the test employee "12345" exists
    When I choose "Joseph Evans" from the "Employee Name" suggestions after typing "Joseph Evans"
    And I click Search
    Then every result has a name containing "Joseph Evans"

  @positive
  Scenario: EL_004 - Search by typed Employee Name without selecting a suggestion
    When I type "s" in the "Employee Name" filter without selecting a suggestion
    And I click Search
    Then the "Employee Name" filter shows no validation error
    And the results include a name containing "s"

  @boundary
  Scenario: EL_005 - Accept 100 characters in Employee Name
    When I fill 100 copies of "A" in the "Employee Name" filter
    And I click Search
    Then the "Employee Name" filter shows no validation error

  @boundary
  Scenario: EL_006 - Show a validation message when Employee Name exceeds 100 characters
    When I fill 101 copies of "A" in the "Employee Name" filter
    And I click Search
    Then the "Employee Name" filter shows the error "Should not exceed 100 characters"

  Scenario: EL_007 - Show no results for an Employee Name that does not exist
    When I type "hfghffjj" in the "Employee Name" filter
    And I click Search
    Then the Records Found label shows "No Records Found"

  @positive
  Scenario: EL_008 - Search by an existing Employee Id
    Given the test employee "12345" exists
    When I enter "12345" in the "Employee Id" filter
    And I click Search
    Then every "Id" in the results contains "12345"

  Scenario: EL_009 - Show no results for an Employee Id that does not exist
    Given no employee has the Employee Id "99999999"
    When I enter "99999999" in the "Employee Id" filter
    And I click Search
    Then the Records Found label shows "No Records Found"

  @positive
  Scenario: EL_010 - Search with an empty Employee Id
    When I click Search
    Then the "Employee Id" filter has the value ""
    And the result list is not empty
    And no result is marked "(Past Employee)"

  Scenario: EL_012 - Show the Employment Status dropdown options
    Then the "Employment Status" filter is a dropdown showing "-- Select --"
    When I open the "Employment Status" filter dropdown
    Then the dropdown options include:
      | Full-Time Contract   |
      | Full-Time Permanent  |
      | Full-Time Probation  |
      | Part-Time Contract   |
      | Part-Time Internship |

  @positive
  Scenario: EL_013 - Filter employees by Employment Status
    Given the test employee "12345" exists
    When I select "Full-Time Permanent" in the "Employment Status" filter
    And I click Search
    Then every "Employment Status" in the results contains "Full-Time Permanent"

  Scenario: EL_014 - Show no results for an Employment Status that no matching employee has
    Given the test employee "12345" exists
    When I enter "12345" in the "Employee Id" filter
    And I select "Freelance" in the "Employment Status" filter
    And I click Search
    Then the Records Found label shows "No Records Found"

  Scenario: EL_015 - Reset Employment Status to its default value
    When I select "Full-Time Contract" in the "Employment Status" filter
    And I click Reset
    Then the "Employment Status" filter is a dropdown showing "-- Select --"

  @positive
  Scenario: EL_016 - Default Include value is Current Employees Only
    Then the "Include" filter is a dropdown showing "Current Employees Only"
    And no result is marked "(Past Employee)"

  Scenario: EL_017 - Show the Include options
    When I open the "Include" filter dropdown
    Then the dropdown options are exactly:
      | Current Employees Only     |
      | Current and Past Employees |
      | Past Employees Only        |
    And the selected dropdown option is "Current Employees Only"

  @positive
  Scenario: EL_018 - Search without conditions returns current employees only
    Given the test employee "56421" exists
    When I click Search
    Then no result is marked "(Past Employee)"

  @positive
  Scenario: EL_019 - Show past employees when Include is Past Employees Only
    Given the test employee "56421" exists
    When I select "Past Employees Only" in the "Include" filter
    And I click Search
    Then every result is marked "(Past Employee)"

  Scenario: EL_020 - Show no results when no past employee matches the search
    Given the test employee "12345" exists
    When I enter "12345" in the "Employee Id" filter
    And I select "Past Employees Only" in the "Include" filter
    And I click Search
    Then the Records Found label shows "No Records Found"

  @positive
  Scenario: EL_021 - Show both current and past employees
    Given the test employee "56421" exists
    When I select "Current and Past Employees" in the "Include" filter
    And I click Search
    Then the Records Found count is greater than the number of "Current Employees Only" employees in PIM

  @positive
  Scenario: EL_022 - Apply Include filter only after clicking Search
    Given the test employee "56421" exists
    And I note the current results
    When I select "Past Employees Only" in the "Include" filter
    Then the results are unchanged
    When I click Search
    Then every result is marked "(Past Employee)"

  Scenario: EL_023 - Reset Include to Current Employees Only
    When I select "Past Employees Only" in the "Include" filter
    And I click Reset
    Then the "Include" filter is a dropdown showing "Current Employees Only"

  Scenario: EL_024 - Show the Supervisor Name autocomplete field
    Then the "Supervisor Name" filter is an autocomplete field with placeholder "Type for hints..."

  @positive
  Scenario: EL_025 - Choose a Supervisor from suggestions
    Given the test employee "56420" exists
    When I choose "Joseph Evans" from the "Supervisor Name" suggestions after typing "Joseph"
    Then the "Supervisor Name" filter shows the name "Joseph Evans"

  @positive
  Scenario: EL_026 - Search by a Supervisor selected from suggestions
    Given the test employee "56420" exists
    When I choose "Joseph Evans" from the "Supervisor Name" suggestions after typing "Joseph"
    And I click Search
    Then every "Supervisor" in the results contains "Joseph Evans"

  Scenario: EL_027 - Show no suggestions for a Supervisor that does not exist
    When I type "Nhut" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  Scenario: EL_028 - Show Invalid when typed Supervisor Name is not selected
    Given the test employee "56420" exists
    And I note the current results
    When I type "Joseph Evans" in the "Supervisor Name" filter without selecting a suggestion
    And I click Search
    Then the "Supervisor Name" filter shows the error "Invalid" with a red border
    And the results are unchanged

  Scenario: EL_029 - Show no suggestions for a blank Supervisor Name
    When I type " " in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  Scenario: EL_030 - Show no suggestions for a malformed Supervisor Name
    When I type "Ale Ăx012%" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  Scenario: EL_031 - Show Invalid when searching with a malformed Supervisor Name
    When I type "Ale Ăx012%" in the "Supervisor Name" filter without selecting a suggestion
    And I click Search
    Then the "Supervisor Name" filter shows the error "Invalid" with a red border

  Scenario: EL_032 - Show an error for an emoji in Supervisor Name
    When I type "😀" in the "Supervisor Name" filter
    Then the page displays the message "Unexpected Error Occurred"

  @boundary
  Scenario: EL_033 - Search suggestions with 100 characters in Supervisor Name
    When I fill 100 copies of "a" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  @boundary
  Scenario: EL_034 - Show a validation message for 101 characters in Supervisor Name
    When I fill 101 copies of "a" in the "Supervisor Name" filter
    And I click Search
    Then the "Supervisor Name" filter shows the error "Should not exceed 100 characters"

  Scenario: EL_035 - Reset the Supervisor Name filter
    Given the test employee "56420" exists
    When I choose "Joseph Evans" from the "Supervisor Name" suggestions after typing "Joseph"
    And I click Reset
    Then the "Supervisor Name" filter has the value ""

  Scenario: EL_036 - Show Job Title options in alphabetical order
    When I open the "Job Title" filter dropdown
    Then the Job Title options are sorted alphabetically and can be scrolled

  @positive
  Scenario: EL_037 - Filter employees by Job Title
    Given the test employee "12345" exists
    When I select "Account Assistant" in the "Job Title" filter
    And I click Search
    Then every "Job Title" in the results contains "Account Assistant"

  Scenario: EL_038 - Save a selected Job Title and keep it after reload
    Given a new test employee "56422"
    When I open employee "56422" on the Job tab
    And I select "Account Assistant" in the Job tab "Job Title" dropdown
    And I reload the Job tab
    Then the Job tab "Job Title" dropdown shows "Account Assistant"

  Scenario: EL_039 - Do not save typed Job Title text without selecting an option
    Given a new test employee "56422"
    When I open employee "56422" on the Job tab
    And I type "A" in the Job tab "Job Title" dropdown without choosing an option
    And I save the Job tab changes and reload the page
    Then the Job tab "Job Title" dropdown shows "-- Select --"

  Scenario: EL_040 - Reset the Job Title filter
    When I select "Account Assistant" in the "Job Title" filter
    And I click Reset
    Then the "Job Title" filter is a dropdown showing "-- Select --"

  Scenario: EL_041 - Show Sub Unit options in a hierarchy
    When I open the "Sub Unit" filter dropdown
    Then the Sub Unit dropdown shows the hierarchy:
      | OrangeHRM         | 0 |
      | Engineering       | 1 |
      | Development       | 2 |
      | Quality Assurance | 2 |
      | TechOps           | 2 |
      | Sales & Marketing | 1 |
      | Sales             | 2 |
      | Marketing         | 2 |

  @positive
  Scenario: EL_042 - Filter by a parent Sub Unit and its children
    Given the test employee "56420" exists
    When I select "Engineering" in the "Sub Unit" filter
    And I click Search
    Then every result has a "Sub Unit" value in:
      | Engineering       |
      | Development       |
      | Quality Assurance |
      | TechOps           |

  @positive
  Scenario: EL_043 - Filter by one child Sub Unit only
    Given the test employee "56420" exists
    When I select "Quality Assurance" in the "Sub Unit" filter
    And I click Search
    Then every "Sub Unit" in the results contains "Quality Assurance"

  Scenario: EL_044 - Save a selected Sub Unit and keep it after reload
    Given a new test employee "56422"
    When I open employee "56422" on the Job tab
    And I select "Administration" in the Job tab "Sub Unit" dropdown
    And I reload the Job tab
    Then the Job tab "Sub Unit" dropdown shows "Administration"

  Scenario: EL_045 - Do not save typed Sub Unit text without selecting an option
    Given a new test employee "56422"
    When I open employee "56422" on the Job tab
    And I type "A" in the Job tab "Sub Unit" dropdown without choosing an option
    And I save the Job tab changes and reload the page
    Then the Job tab "Sub Unit" dropdown shows "-- Select --"

  Scenario: EL_046 - Reset the Sub Unit filter
    When I select "Development" in the "Sub Unit" filter
    And I click Reset
    Then the "Sub Unit" filter is a dropdown showing "-- Select --"

  @known-defect
  Scenario: EL_047 - Reset after typing a Sub Unit value
    When I press "D" in the "Sub Unit" filter dropdown
    Then the "Sub Unit" filter is a dropdown showing "Development"
    When I click Reset
    Then the "Sub Unit" filter is a dropdown showing "-- Select --"

  Scenario: EL_048 - Add an employee from Employee List
    When I click Add and create an employee with first name "Truong" and last name "Nhut"
    Then the employee save success message is displayed

  Scenario: EL_049 - Edit an employee from Employee List
    Given a new test employee "56422"
    When I edit employee "56422" to first name "Nguyen" and last name "Tung"
    Then the message "Successfully Updated" is displayed

  Scenario: EL_050 - Delete an employee from Employee List
    Given a new test employee "56422"
    When I delete employee "56422" from the results
    Then the message "Successfully Deleted" is displayed
    And the employee "56422" is no longer in the results

  Scenario Outline: <id> - Sort <column> in <direction> order
    When I sort the "<column>" column in "<direction>" order
    Then the "<column>" column is sorted in "<direction>" order

    Examples:
      | id     | column                | direction  |
      | EL_051 | Id                    | Ascending  |
      | EL_052 | Id                    | Descending |
      | EL_053 | First (& Middle) Name | Ascending  |
      | EL_054 | First (& Middle) Name | Descending |
      | EL_055 | Last Name             | Ascending  |
      | EL_056 | Last Name             | Descending |
      | EL_057 | Job Title             | Ascending  |
      | EL_058 | Job Title             | Descending |
      | EL_059 | Employment Status     | Ascending  |
      | EL_060 | Employment Status     | Descending |
      | EL_061 | Sub Unit              | Ascending  |
      | EL_062 | Sub Unit              | Descending |
      | EL_063 | Supervisor            | Ascending  |
      | EL_064 | Supervisor            | Descending |
