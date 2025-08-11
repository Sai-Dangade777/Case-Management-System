# Testing Instructions

## Overview
This document provides step-by-step instructions for testing the Case Milestone & Deadline Tracking System. Follow these instructions to verify that the system is working correctly.

## Prerequisites
1. Google account with access to Google Sheets and permission to run Google Apps Script
2. A copy of the Case Management System Google Sheet
3. Gmail account (for testing email notifications)

## Test Plan

### Test 1: Initial Setup and Configuration
1. Open the Google Sheet
2. Click on "Case Management" menu in the toolbar
3. Select "Configure Settings"
4. In the dialog that appears:
   - Enter your email address as the Admin Email
   - Leave Warning Days as "7, 3, 1"
   - Add at least two team members with their email addresses
5. Click "Save Configuration"
6. **Expected Result**: The Configuration sheet should be populated with the settings you entered

### Test 2: Adding Case Data
1. Navigate to the Cases sheet
2. Add a test case with the following information:
   - Case ID: TEST-001
   - Client Name: Test Client
   - Case Type: Test Case
   - Start Date: Today's date
   - Status: Active
   - Case Officer: [Your name]
   - Priority: High
   - Client Email: [Your email]
   - Case Notes: Test case for system verification
3. **Expected Result**: The case should be added to the Cases sheet

### Test 3: Adding Milestones
1. Navigate to the Milestones sheet
2. Add the following milestones:
   - **Milestone 1**:
     - ID: M-TEST-001
     - Case ID: TEST-001
     - Milestone: Document Collection
     - Deadline: Tomorrow's date
     - Assignee: [Your name]
     - Completed: (leave blank)
     - Notifications Sent: (leave blank)
   - **Milestone 2**:
     - ID: M-TEST-002
     - Case ID: TEST-001
     - Milestone: Filing Deadline
     - Deadline: 8 days from today
     - Assignee: [Your name]
     - Completed: (leave blank)
     - Notifications Sent: (leave blank)
3. **Expected Result**: Both milestones should be added to the Milestones sheet

### Test 4: Running Deadline Check Manually
1. Click on "Case Management" menu
2. Select "Check Upcoming Deadlines"
3. **Expected Result**: 
   - You should receive an email notification about Milestone 1 (Document Collection) since it's due tomorrow
   - The "Notifications Sent" cell for this milestone should be updated to "1" (1 day)
   - No notification should be sent for Milestone 2 as it's not within the warning period yet

### Test 5: Testing Milestone Completion
1. Navigate to the Milestones sheet
2. For Milestone 1 (M-TEST-001), enter today's date in the "Completed" column
3. Run the deadline check again (Case Management > Check Upcoming Deadlines)
4. **Expected Result**: No additional notification should be sent for the completed milestone

### Test 6: Dashboard Refresh
1. Click on "Case Management" menu
2. Select "Refresh Dashboard"
3. Navigate to the Dashboard sheet
4. **Expected Result**:
   - Dashboard should show updated metrics including 1 active case
   - The upcoming deadlines section should show Milestone 2
   - The completed milestones count should be 1

### Test 7: Summary Report
1. Click on "Case Management" menu
2. Select "Send Summary Report"
3. Check your email inbox
4. **Expected Result**: You should receive a summary report email containing:
   - A list of upcoming deadlines (should include Milestone 2)
   - A list of completed milestones (should include Milestone 1)
   - Summary metrics at the top

## Edge Case Testing

### Test 8: Multiple Deadlines on Same Day
1. Add two more milestones with the same deadline date
2. Run deadline check
3. **Expected Result**: You should receive separate notifications for each milestone

### Test 9: System Behavior with Invalid Data
1. Add a milestone with an invalid date format or missing required fields
2. Run deadline check
3. **Expected Result**: The script should skip the invalid entry and log an error without crashing

### Test 10: Overdue Items
1. Add a milestone with a deadline that has already passed
2. Run deadline check and refresh dashboard
3. **Expected Result**: 
   - The overdue item should appear in the dashboard under "Overdue Items"
   - The item should be highlighted in red

## Troubleshooting Common Issues

If notifications are not being sent:
1. Check that your email address is correctly entered in the Configuration sheet
2. Make sure the script has authorization to send emails (you may need to authorize it on first run)
3. Check your spam folder for the notification emails

If the dashboard is not updating:
1. Make sure you have a sheet named "Dashboard" in the spreadsheet
2. Try running the refresh function manually from the menu

## AI Integration Testing

To test the AI integration capabilities (if implemented):

1. Navigate to the Cases sheet
2. Add a test case with complex client notes
3. Use the AI summary function to generate a concise summary
4. Verify that the summary accurately reflects the key points from the notes

## Reporting Bugs

If you encounter any issues during testing, please document:
1. Which test was being performed
2. The exact steps that led to the issue
3. Any error messages displayed
4. Screenshots if possible
