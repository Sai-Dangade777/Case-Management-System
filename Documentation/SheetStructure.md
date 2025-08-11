# Google Sheet Structure Documentation

## Overview
This document describes the structure of the Google Sheet used by the Case Milestone & Deadline Tracking System. The sheet contains multiple tabs (sheets) that work together to store case data, milestones, configuration settings, and display dashboard information.

## Sheet Structure

### 1. Cases Sheet
This sheet stores information about all cases in the system.

| Column Name | Description | Example |
|-------------|-------------|---------|
| Case ID | Unique identifier for the case | CASE-001 |
| Client Name | Name of the client | ABC Corporation |
| Case Type | Type of case | Immigration Visa |
| Start Date | When the case was opened | 2025-07-01 |
| Status | Current status of the case | Active |
| Case Officer | Primary person responsible | Jane Smith |
| Priority | Case priority level | High |
| Client Email | Client's email address | client@abccorp.com |
| Case Notes | General notes about the case | Client requires expedited processing |

Sample Data:
```
Case ID | Client Name     | Case Type           | Start Date  | Status  | Case Officer | Priority | Client Email         | Case Notes
--------|-----------------|--------------------|-------------|---------|--------------|----------|---------------------|---------------------------
CASE-001| ABC Corporation | Work Visa          | 2025-07-01  | Active  | Jane Smith   | High     | client@abccorp.com  | Expedited processing
CASE-002| John Doe        | Citizenship        | 2025-06-15  | Active  | Mark Johnson | Medium   | john.doe@email.com  | Missing supporting documents
CASE-003| XYZ LLC         | Corporate Filing   | 2025-07-05  | Active  | Jane Smith   | Low      | contact@xyzllc.com  | Annual filing required
```

### 2. Milestones Sheet
This sheet tracks all milestones, deadlines, and their status for each case.

| Column Name | Description | Example |
|-------------|-------------|---------|
| ID | Unique identifier for the milestone | M-001 |
| Case ID | Reference to the parent case | CASE-001 |
| Milestone | Description of the milestone | Document Submission |
| Deadline | Due date for the milestone | 2025-08-15 |
| Assignee | Person responsible for this milestone | Jane Smith |
| Completed | Date when milestone was completed (empty if not completed) | 2025-08-10 |
| Notifications Sent | Record of which notifications were sent (days) | 7, 3 |
| Notes | Additional information about the milestone | Client needs to provide passport copies |

Sample Data:
```
ID    | Case ID  | Milestone           | Deadline    | Assignee      | Completed   | Notifications Sent | Notes
------|----------|---------------------|-------------|---------------|-------------|-------------------|---------------------------
M-001 | CASE-001 | Document Submission | 2025-08-15  | Jane Smith    | 2025-08-10  | 7, 3              | All documents received
M-002 | CASE-001 | Filing Deadline     | 2025-08-30  | Jane Smith    |             | 7                 | Missing one signature
M-003 | CASE-002 | Interview Prep      | 2025-08-10  | Mark Johnson  |             | 7, 3, 1           | Client needs coaching
M-004 | CASE-002 | Document Review     | 2025-07-25  | Mark Johnson  | 2025-07-23  | 7, 3              | Documents verified
M-005 | CASE-003 | Payment Deadline    | 2025-08-01  | Jane Smith    | 2025-07-31  | 7, 3              | Payment received
```

### 3. Configuration Sheet
This sheet stores system settings and user configuration.

| Setting | Value |
|---------|-------|
| Admin Email | admin@example.com |
| Warning Days | 7, 3, 1 |
| Team_Jane_Smith_Email | jane.smith@example.com |
| Team_Mark_Johnson_Email | mark.johnson@example.com |

### 4. Dashboard Sheet
This sheet is generated automatically by the script and displays a visual summary of case statuses, upcoming deadlines, and key metrics.

## How Data Flows Through the System

1. **Case Creation**: 
   - New cases are entered in the Cases sheet
   - Each case is assigned a unique Case ID

2. **Milestone Setup**:
   - For each case, relevant milestones and deadlines are added to the Milestones sheet
   - Each milestone references its parent case via Case ID

3. **Daily Deadline Check**:
   - The Apps Script runs daily to check all active milestones
   - When a deadline is approaching (based on Warning Days in Config), notifications are sent
   - The "Notifications Sent" column is updated to track which warnings have been sent

4. **Milestone Completion**:
   - When a milestone is completed, the "Completed" column is updated with the completion date
   - The script will no longer send notifications for completed milestones

5. **Dashboard Updates**:
   - The dashboard is refreshed daily to show current metrics
   - It displays summary counts, upcoming deadlines, and performance statistics

6. **Weekly Summary Report**:
   - Every Monday, a summary report is generated and emailed to team members
   - The report highlights overdue items, upcoming deadlines, and recently completed items

## Implementation Notes

1. **Date Handling**: All dates are stored in the sheet as actual date objects, not strings
2. **Formulas**: The sheet uses minimal formulas as most calculations are handled by the script
3. **Data Validation**: Key fields have data validation to ensure correct data entry
4. **Protected Ranges**: Configuration and formula cells are protected to prevent accidental changes
