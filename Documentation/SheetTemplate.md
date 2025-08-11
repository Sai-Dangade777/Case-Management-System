# Google Sheet Template Structure

This document provides the template structure for the Google Sheet that works with the Case Milestone & Deadline Tracking System. To implement this solution, you would need to create a Google Sheet with the following structure.

## Sheet: "Cases"

### Headers (Row 1):
- Case ID
- Client Name
- Case Type
- Start Date
- Status
- Case Officer
- Priority
- Client Email
- Case Notes

### Sample Data (Rows 2-4):
```
CASE-001,ABC Corporation,Work Visa,2025-07-01,Active,Jane Smith,High,client@abccorp.com,Expedited processing needed
CASE-002,John Doe,Citizenship,2025-06-15,Active,Mark Johnson,Medium,john.doe@email.com,Missing supporting documents
CASE-003,XYZ LLC,Corporate Filing,2025-07-05,Active,Jane Smith,Low,contact@xyzllc.com,Annual filing required
```

## Sheet: "Milestones"

### Headers (Row 1):
- ID
- Case ID
- Milestone
- Deadline
- Assignee
- Completed
- Notifications Sent
- Notes

### Sample Data (Rows 2-6):
```
M-001,CASE-001,Document Submission,2025-08-15,Jane Smith,2025-08-10,"7, 3",All documents received
M-002,CASE-001,Filing Deadline,2025-08-30,Jane Smith,,7,Missing one signature
M-003,CASE-002,Interview Prep,2025-08-10,Mark Johnson,,"7, 3, 1",Client needs coaching
M-004,CASE-002,Document Review,2025-07-25,Mark Johnson,2025-07-23,"7, 3",Documents verified
M-005,CASE-003,Payment Deadline,2025-08-01,Jane Smith,2025-07-31,"7, 3",Payment received
```

## Sheet: "Configuration"

### Headers (Row 1):
- Setting
- Value

### Sample Data (Rows 2-5):
```
Admin Email,admin@example.com
Warning Days,"7, 3, 1"
Team_Jane_Smith_Email,jane.smith@example.com
Team_Mark_Johnson_Email,mark.johnson@example.com
```

## Sheet: "Dashboard"
This sheet will be populated automatically by the script. It doesn't require initial structure as the script will create it.

## Data Validation Rules

### Cases Sheet:
- Status: List validation with options: "Active", "Closed", "On Hold", "Archived"
- Priority: List validation with options: "High", "Medium", "Low"
- Start Date: Date validation

### Milestones Sheet:
- Deadline: Date validation
- Completed: Date validation (optional field)

## Implementation Steps

1. Create a new Google Sheet
2. Create the four sheets with the names "Cases", "Milestones", "Configuration", and "Dashboard"
3. Add the headers to each sheet as specified above
4. Add the sample data for testing
5. Set up data validation rules for the appropriate columns
6. Open the Script Editor (Extensions > Apps Script)
7. Copy and paste the Apps Script code from the CaseMilestoneTracker.js file
8. Save the project
9. Authorize the script when prompted
10. Refresh the sheet to see the "Case Management" menu appear
11. Use the "Configure Settings" option to set up your system

## Notes on Using Date Fields

For the date fields in Google Sheets:
- Enter dates in the format YYYY-MM-DD
- Google Sheets will automatically convert them to date objects
- The script expects actual date objects, not text strings formatted as dates
- When entering dates manually, you can also use the date picker provided by Google Sheets

## Initial Testing

After setting up the sheet:
1. Click on "Case Management" > "Refresh Dashboard" to generate the dashboard
2. Click on "Case Management" > "Check Upcoming Deadlines" to test the notification system
3. Follow the full testing instructions in the TestingInstructions.md document
