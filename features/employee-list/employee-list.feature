@employeeList
Feature: Employee List

  # Employee List test data: 56420 Shii Hoshino (Full-Time Permanent), 56421 Shii Yorukawa (Past Employee),
  # 56422 Shii Senpai is the supervisor of 56423 Shii Kouhai; 12345 Joseph Evans is used for name/ID search.
  Background:
    Given I am logged in and on the Employee List page

  @employee-name @ui @EL_001
  Scenario: EL_001 - Display Employee List filters and table layout
    Then the Employee Information filter shows the fields:
      | Employee Name     |
      | Employee Id       |
      | Employment Status |
      | Include           |
      | Supervisor Name   |
      | Job Title         |
      | Sub Unit          |
    And the Employee List layout is visible

  @employee-name @positive @employee-list-data @EL_002
  Scenario: EL_002 - Show Employee Name suggestions matching typed text
    When I type "Jo" in the "Employee Name" filter
    Then the "Employee Name" suggestions include "Joseph Evans"
    And every "Employee Name" suggestion contains "Jo"

  @employee-name @positive @employee-list-data @EL_003
  Scenario: EL_003 - Search for an Employee Name selected from suggestions
    When I choose "Joseph Evans" from the "Employee Name" suggestions after typing "Joseph Evans"
    And I click Search
    Then the Records Found label shows "(1) Record Found"
    And the results contain only employee "12345"

  @employee-name @positive @employee-list-data @EL_004
  Scenario: EL_004 - Search by typed Employee Name without selecting a suggestion
    When I type "s" in the "Employee Name" filter without selecting a suggestion
    And I click Search
    Then the "Employee Name" filter shows no validation error
    And the results include a name containing "s"

  @employee-name @boundary @EL_005
  Scenario: EL_005 - Accept 100 characters in Employee Name
    When I fill 100 copies of "A" in the "Employee Name" filter
    Then the "Employee Name" filter has 100 characters
    And the "Employee Name" filter shows no validation error

  @employee-name @validation @EL_006
  Scenario: EL_006 - Show a validation message when Employee Name exceeds 100 characters
    When I fill 101 copies of "A" in the "Employee Name" filter
    Then the "Employee Name" filter has 101 characters
    And the "Employee Name" filter shows the error "Should not exceed 100 characters"

  @employee-name @negative @EL_007
  Scenario: EL_007 - Show no results for an Employee Name that does not exist
    When I type "hfghffjj" in the "Employee Name" filter
    And I click Search
    Then the Records Found label shows "No Records Found"
    And the result list is empty

  @employee-id @positive @employee-list-data @EL_008
  Scenario: EL_008 - Search by an existing Employee Id
    When I enter "12345" in the "Employee Id" filter
    And I click Search
    Then the results include employee "12345"
    And every result has an "Id" containing "12345"

  @employee-id @negative @EL_009
  Scenario: EL_009 - Show no results for an Employee Id that does not exist
    When I enter "99999999" in the "Employee Id" filter
    And I click Search
    Then the Records Found label shows "No Records Found"
    And the result list is empty

  @employee-id @positive @EL_010
  Scenario: EL_010 - Search with an empty Employee Id
    Then the "Employee Id" filter is a text field
    When I click Search
    Then the "Employee Id" filter has the value ""
    And no result is marked "(Past Employee)"

  @employee-id @boundary @slow @EL_011
  Scenario: EL_011 - Enter two million characters in Employee Id
    When I fill 2000000 copies of "B" in the "Employee Id" filter
    Then the "Employee Id" filter has 2000000 characters
    And the "Employee Id" filter shows no validation error

  @employment-status @ui @EL_012
  Scenario: EL_012 - Show the Employment Status dropdown options
    Then the "Employment Status" filter is a dropdown showing "-- Select --"
    When I open the "Employment Status" filter dropdown
    Then the dropdown options include:
      | Full-Time Contract   |
      | Full-Time Permanent  |
      | Full-Time Probation  |
      | Part-Time Contract   |
      | Part-Time Internship |

  @employment-status @positive @employee-list-data @EL_013
  Scenario: EL_013 - Filter employees by Employment Status
    When I select "Full-Time Permanent" in the "Employment Status" filter
    And I click Search
    Then every result has "Full-Time Permanent" in the "Employment Status" column
    And the results include employee "56420"

  @employment-status @negative @EL_014
  Scenario: EL_014 - Show no results for an Employment Status without employees
    When I select "Freelance" in the "Employment Status" filter
    And I click Search
    Then the Records Found label shows "No Records Found"
    And the result list is empty

  @employment-status @reset @EL_015
  Scenario: EL_015 - Reset Employment Status to its default value
    When I select "Full-Time Contract" in the "Employment Status" filter
    And I click Reset
    Then the "Employment Status" filter is a dropdown showing "-- Select --"

  @include @positive @EL_016
  Scenario: EL_016 - Default Include value is Current Employees Only
    Then the "Include" filter is a dropdown showing "Current Employees Only"
    And no result is marked "(Past Employee)"

  @include @ui @EL_017
  Scenario: EL_017 - Show the Include options
    When I open the "Include" filter dropdown
    Then the dropdown options are exactly:
      | Current Employees Only     |
      | Current and Past Employees |
      | Past Employees Only        |
    And the selected dropdown option is "Current Employees Only"

  @include @positive @employee-list-data @EL_018
  Scenario: EL_018 - Search without conditions returns current employees only
    Then the "Include" filter is a dropdown showing "Current Employees Only"
    When I click Search
    Then no result is marked "(Past Employee)"

  @include @positive @employee-list-data @employee-list-past-data @EL_019
  Scenario: EL_019 - Show past employees when Include is Past Employees Only
    When I select "Past Employees Only" in the "Include" filter
    And I click Search
    Then every result is marked "(Past Employee)"

  # Requires a test account/environment with no past employees, as stated in the Excel precondition.
  @include @negative @requires-empty-past-data @EL_020
  Scenario: EL_020 - Show no results when there are no past employees
    When I select "Past Employees Only" in the "Include" filter
    And I click Search
    Then the Records Found label shows "No Records Found"
    And the result list is empty

  @include @positive @employee-list-data @employee-list-past-data @EL_021
  Scenario: EL_021 - Show both current and past employees
    When I select "Current and Past Employees" in the "Include" filter
    And I click Search
    Then the Records Found count is greater than the number of "Current Employees Only" employees in PIM
    And the results include employee "56421"

  @include @positive @employee-list-data @employee-list-past-data @EL_022
  Scenario: EL_022 - Apply Include filter only after clicking Search
    Given I note the current results
    When I select "Past Employees Only" in the "Include" filter
    Then the results are unchanged
    When I click Search
    Then every result is marked "(Past Employee)"

  @include @reset @EL_023
  Scenario: EL_023 - Reset Include to Current Employees Only
    When I select "Past Employees Only" in the "Include" filter
    And I click Reset
    Then the "Include" filter is a dropdown showing "Current Employees Only"

  @supervisor-name @ui @EL_024
  Scenario: EL_024 - Show the Supervisor Name autocomplete field
    Then the Employee Information filter shows the fields:
      | Supervisor Name |
    And the "Supervisor Name" filter is an autocomplete field with placeholder "Type for hints..."

  @supervisor-name @positive @employee-list-data @EL_025
  Scenario: EL_025 - Choose a Supervisor from suggestions
    When I choose "Shii Senpai" from the "Supervisor Name" suggestions after typing "Senpai"
    Then the "Supervisor Name" filter shows the name "Shii Senpai"
    And the "Supervisor Name" filter shows no validation error

  @supervisor-name @positive @employee-list-data @EL_026
  Scenario: EL_026 - Search by a Supervisor selected from suggestions
    When I choose "Shii Senpai" from the "Supervisor Name" suggestions after typing "Senpai"
    And I click Search
    Then every result has "Shii Senpai" in the "Supervisor" column
    And the results include employee "56423"

  @supervisor-name @negative @EL_027
  Scenario: EL_027 - Show no suggestions for a Supervisor that does not exist
    When I type "Nhut" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  @supervisor-name @validation @employee-list-data @EL_028
  Scenario: EL_028 - Show Invalid when typed Supervisor Name is not selected
    Given I note the current results
    When I type "Shii Senpai" in the "Supervisor Name" filter without selecting a suggestion
    And I click Search
    Then the "Supervisor Name" filter shows the error "Invalid" with a red border
    And the results are unchanged

  @supervisor-name @negative @EL_029
  Scenario: EL_029 - Search with an empty Supervisor Name
    When I click Search
    Then the Records Found label shows "No Records Found"
    And the result list is empty

  @supervisor-name @negative @EL_030
  Scenario: EL_030 - Show no suggestions for a malformed Supervisor Name
    When I type "Ale Ăx012%" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  @supervisor-name @validation @EL_031
  Scenario: EL_031 - Show Invalid when searching with a malformed Supervisor Name
    When I type "Ale Ăx012%" in the "Supervisor Name" filter without selecting a suggestion
    And I click Search
    Then the "Supervisor Name" filter shows the error "Invalid" with a red border

  @supervisor-name @error @EL_032
  Scenario: EL_032 - Show an error for an emoji in Supervisor Name
    When I enter "😀" in the "Supervisor Name" filter
    Then the page displays the message "Unexpected Error Occurred"

  @supervisor-name @boundary @EL_033
  Scenario: EL_033 - Search suggestions with 100 characters in Supervisor Name
    When I fill 100 copies of "a" in the "Supervisor Name" filter
    Then the "Supervisor Name" suggestion list shows "No Records Found"

  @supervisor-name @boundary @validation @EL_034
  Scenario: EL_034 - Show a validation message for 101 characters in Supervisor Name
    When I fill 101 copies of "a" in the "Supervisor Name" filter
    Then the "Supervisor Name" filter shows the error "Should not exceed 100 character"

  @supervisor-name @reset @employee-list-data @EL_035
  Scenario: EL_035 - Reset the Supervisor Name filter
    When I choose "Shii Senpai" from the "Supervisor Name" suggestions after typing "Senpai"
    And I click Reset
    Then the "Supervisor Name" filter has the value ""

  @job-title @ui @EL_036
  Scenario: EL_036 - Show Job Title options in alphabetical order
    When I open the "Job Title" filter dropdown
    Then the Job Title options are sorted alphabetically and can be scrolled


  # These scenarios are present in the latest workbook. The BA document labels Job tab changes and Add Employee as out of scope for Employee List; retained here to follow the workbook test cases.
  @job-title @positive @employee-list-data @EL_037
  Scenario: EL_037 - Filter employees by Job Title
    When I select "Account Assistant" in the "Job Title" filter
    And I click Search
    Then every result has "Account Assistant" in the "Job Title" column
    And the results include employee "56420"

  @job-title @employee-list-data @EL_038
  Scenario: EL_038 - Save a selected Job Title and keep it after reload
    When I open employee "56425" on the Job tab
    And I select "Account Assistant" in the Job tab "Job Title" dropdown
    And I reload the Job tab
    Then the Job tab "Job Title" dropdown shows "Account Assistant"

  @job-title @employee-list-data @EL_039
  Scenario: EL_039 - Do not save typed Job Title text without selecting an option
    When I open employee "56426" on the Job tab
    And I type "A" in the Job tab "Job Title" dropdown without choosing an option
    And I save the Job tab changes and reload the page
    Then the Job tab "Job Title" dropdown shows "-- Select --"

  @job-title @reset @EL_040
  Scenario: EL_040 - Reset the Job Title filter
    When I select "Account Assistant" in the "Job Title" filter
    And I click Reset
    Then the "Job Title" filter is a dropdown showing "-- Select --"

  @sub-unit @ui @EL_041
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

  @sub-unit @positive @employee-list-data @EL_042
  Scenario: EL_042 - Filter by a parent Sub Unit and its children
    When I select "Engineering" in the "Sub Unit" filter
    And I click Search
    Then every result has a "Sub Unit" value in:
      | Engineering       |
      | Development       |
      | Quality Assurance |
      | TechOps           |
    And the results include employee "56420"
    And the results include employee "56423"
    And the results include employee "56424"

  @sub-unit @positive @employee-list-data @EL_043
  Scenario: EL_043 - Filter by one child Sub Unit only
    When I select "Quality Assurance" in the "Sub Unit" filter
    And I click Search
    Then every result has "Quality Assurance" in the "Sub Unit" column
    And the results include employee "56423"

  @sub-unit @employee-list-data @EL_044
  Scenario: EL_044 - Save a selected Sub Unit and keep it after reload
    When I open employee "56427" on the Job tab
    And I select "Administration" in the Job tab "Sub Unit" dropdown
    And I reload the Job tab
    Then the Job tab "Sub Unit" dropdown shows "Administration"

  @sub-unit @employee-list-data @EL_045
  Scenario: EL_045 - Do not save typed Sub Unit text without selecting an option
    When I open employee "56428" on the Job tab
    And I type "A" in the Job tab "Sub Unit" dropdown without choosing an option
    And I save the Job tab changes and reload the page
    Then the Job tab "Sub Unit" dropdown shows "-- Select --"

  @sub-unit @reset @EL_046
  Scenario: EL_046 - Reset the Sub Unit filter
    When I select "Development" in the "Sub Unit" filter
    And I click Reset
    Then the "Sub Unit" filter is a dropdown showing "-- Select --"

  @sub-unit @reset @EL_047
  Scenario: EL_047 - Reset after typing a Sub Unit value
    When I click Reset after typing "D" in the "Sub Unit" dropdown
    Then the "Sub Unit" filter is a dropdown showing "-- Select --"

  @employee-list-data @employee-list-add-data @EL_048
  Scenario: EL_048 - Add an employee from Employee List
    When I click Add and create an employee with first name "Truong" and last name "Nhut"
    Then the employee save success message is displayed

  @employee-list-data @EL_049
  Scenario: EL_049 - Edit an employee from Employee List
    When I edit employee "56429" to first name "Nguyen" and last name "Tung"

  @employee-list-data @EL_050
  Scenario: EL_050 - Delete an employee from Employee List
    When I delete employee "56430" from the results
    Then the deletion success message is displayed
    And the employee "56430" is no longer in the results

  @sorting @employee-list-data @EL_051
  Scenario: EL_051 - Sort Id in ascending order
    When I sort the "Id" column in "Ascending" order
    Then the "Id" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_052
  Scenario: EL_052 - Sort Id in descending order
    When I sort the "Id" column in "Descending" order
    Then the "Id" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_053
  Scenario: EL_053 - Sort First (& Middle) Name in ascending order
    When I sort the "First (& Middle) Name" column in "Ascending" order
    Then the "First (& Middle) Name" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_054
  Scenario: EL_054 - Sort First (& Middle) Name in descending order
    When I sort the "First (& Middle) Name" column in "Descending" order
    Then the "First (& Middle) Name" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_055
  Scenario: EL_055 - Sort Last Name in ascending order
    When I sort the "Last Name" column in "Ascending" order
    Then the "Last Name" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_056
  Scenario: EL_056 - Sort Last Name in descending order
    When I sort the "Last Name" column in "Descending" order
    Then the "Last Name" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_057
  Scenario: EL_057 - Sort Job Title in ascending order
    When I sort the "Job Title" column in "Ascending" order
    Then the "Job Title" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_058
  Scenario: EL_058 - Sort Job Title in descending order
    When I sort the "Job Title" column in "Descending" order
    Then the "Job Title" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_059
  Scenario: EL_059 - Sort Employment Status in ascending order
    When I sort the "Employment Status" column in "Ascending" order
    Then the "Employment Status" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_060
  Scenario: EL_060 - Sort Employment Status in descending order
    When I sort the "Employment Status" column in "Descending" order
    Then the "Employment Status" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_061
  Scenario: EL_061 - Sort Sub Unit in ascending order
    When I sort the "Sub Unit" column in "Ascending" order
    Then the "Sub Unit" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_062
  Scenario: EL_062 - Sort Sub Unit in descending order
    When I sort the "Sub Unit" column in "Descending" order
    Then the "Sub Unit" column is sorted in "Descending" order

  @sorting @employee-list-data @EL_063
  Scenario: EL_063 - Sort Supervisor in ascending order
    When I sort the "Supervisor" column in "Ascending" order
    Then the "Supervisor" column is sorted in "Ascending" order

  @sorting @employee-list-data @EL_064
  Scenario: EL_064 - Sort Supervisor in descending order
    When I sort the "Supervisor" column in "Descending" order
    Then the "Supervisor" column is sorted in "Descending" order
