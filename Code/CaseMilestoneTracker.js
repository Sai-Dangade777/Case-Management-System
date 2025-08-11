/**
 * Case Milestone & Deadline Tracking System
 * 
 * This script automates the tracking of case milestones and deadlines
 * for legal firms, immigration services, and consultancies.
 */

// Global configurations
const CONFIG = {
  NOTIFICATION_EMAIL_FROM: "notifications@example.com",
  WARNING_DAYS: [7, 3, 1], // Days before deadline to send notifications
  SUMMARY_REPORT_DAY: 1,   // 1 = Monday for weekly summaries
  SHEET_NAMES: {
    CASES: "Cases",
    MILESTONES: "Milestones",
    CONFIG: "Configuration",
    DASHBOARD: "Dashboard"
  },
  EMAIL_TEMPLATES: {
    DEADLINE_WARNING: "deadline_warning.html",
    SUMMARY_REPORT: "summary_report.html",
    STATUS_UPDATE: "status_update.html"
  }
};

/**
 * Creates the menu items when the spreadsheet is opened
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Case Management')
    .addItem('Check Upcoming Deadlines', 'checkUpcomingDeadlines')
    .addItem('Send Summary Report', 'sendSummaryReport')
    .addItem('Refresh Dashboard', 'refreshDashboard')
    .addItem('Configure Settings', 'showConfigurationDialog')
    .addToUi();
}

/**
 * Set up time-driven triggers when the spreadsheet is installed
 */
function onInstall() {
  // Create daily trigger to check deadlines
  ScriptApp.newTrigger('checkUpcomingDeadlines')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .create();
  
  // Create weekly trigger for summary reports
  ScriptApp.newTrigger('sendSummaryReport')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(8)
    .create();
  
  // Create daily trigger for dashboard refresh
  ScriptApp.newTrigger('refreshDashboard')
    .timeBased()
    .everyDays(1)
    .atHour(7)
    .create();
}

/**
 * Main function to check for upcoming deadlines and send notifications
 */
function checkUpcomingDeadlines() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const milestonesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.MILESTONES);
  const configSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CONFIG);
  const casesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CASES);
  
  // Exit if any required sheet is missing
  if (!milestonesSheet || !configSheet || !casesSheet) {
    Logger.log("Error: Required sheets not found");
    return;
  }
  
  // Get all milestone data
  const milestoneData = milestonesSheet.getDataRange().getValues();
  const headers = milestoneData[0];
  
  // Get indexes for important columns
  const caseIdIndex = headers.indexOf("Case ID");
  const milestoneIndex = headers.indexOf("Milestone");
  const deadlineIndex = headers.indexOf("Deadline");
  const completedIndex = headers.indexOf("Completed");
  const notifiedIndex = headers.indexOf("Notifications Sent");
  const assigneeIndex = headers.indexOf("Assignee");
  
  // Get configuration data
  const configData = getConfigData(configSheet);
  
  // Process each milestone row (skip header)
  for (let i = 1; i < milestoneData.length; i++) {
    const row = milestoneData[i];
    const caseId = row[caseIdIndex];
    const milestone = row[milestoneIndex];
    const deadline = row[deadlineIndex];
    const completed = row[completedIndex];
    const notified = row[notifiedIndex] ? row[notifiedIndex].split(",").map(day => day.trim()) : [];
    const assignee = row[assigneeIndex];
    
    // Skip if milestone is completed or no valid deadline
    if (completed || !(deadline instanceof Date) || isNaN(deadline.getTime())) {
      continue;
    }
    
    // Get case details
    const caseDetails = getCaseDetails(casesSheet, caseId);
    if (!caseDetails) {
      Logger.log(`Case ID ${caseId} not found`);
      continue;
    }
    
    // Calculate days until deadline
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntilDeadline = Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    // Check if notification should be sent today
    if (CONFIG.WARNING_DAYS.includes(daysUntilDeadline) && !notified.includes(String(daysUntilDeadline))) {
      // Send notification
      sendDeadlineNotification(assignee, caseDetails, milestone, deadline, daysUntilDeadline, configData);
      
      // Update notification record
      notified.push(String(daysUntilDeadline));
      milestonesSheet.getRange(i + 1, notifiedIndex + 1).setValue(notified.join(", "));
      
      // Log the notification
      Logger.log(`Notification sent for Case ${caseId}, Milestone: ${milestone}, Days until deadline: ${daysUntilDeadline}`);
    }
  }
}

/**
 * Gets configuration data from the config sheet
 */
function getConfigData(configSheet) {
  const configData = configSheet.getDataRange().getValues();
  const config = {};
  
  // Skip header row
  for (let i = 1; i < configData.length; i++) {
    const key = configData[i][0];
    const value = configData[i][1];
    
    if (key && value) {
      config[key] = value;
    }
  }
  
  return config;
}

/**
 * Gets case details by case ID
 */
function getCaseDetails(casesSheet, caseId) {
  const caseData = casesSheet.getDataRange().getValues();
  const headers = caseData[0];
  const caseIdIndex = headers.indexOf("Case ID");
  
  // Find the case with matching ID
  for (let i = 1; i < caseData.length; i++) {
    if (caseData[i][caseIdIndex] === caseId) {
      // Create an object with all case details
      const caseDetails = {};
      for (let j = 0; j < headers.length; j++) {
        caseDetails[headers[j]] = caseData[i][j];
      }
      return caseDetails;
    }
  }
  
  return null;
}

/**
 * Sends deadline notification emails
 */
function sendDeadlineNotification(assignee, caseDetails, milestone, deadline, daysUntilDeadline, configData) {
  // Get assignee email from the team directory in config
  const assigneeEmail = getAssigneeEmail(assignee, configData);
  if (!assigneeEmail) {
    Logger.log(`No email found for assignee: ${assignee}`);
    return;
  }
  
  // Format deadline date
  const formattedDeadline = Utilities.formatDate(deadline, Session.getScriptTimeZone(), "MMM dd, yyyy");
  
  // Create email subject
  const subject = daysUntilDeadline === 1 ? 
    `URGENT: ${milestone} due TOMORROW for ${caseDetails["Client Name"]} (${caseDetails["Case ID"]})` :
    `Reminder: ${milestone} due in ${daysUntilDeadline} days for ${caseDetails["Client Name"]} (${caseDetails["Case ID"]})`;
  
  // Create email body
  const htmlBody = `
    <h2>Deadline Reminder</h2>
    <p>This is a reminder about an upcoming deadline for one of your cases:</p>
    <table style="border-collapse: collapse; width: 100%; border: 1px solid #ddd;">
      <tr style="background-color: #f2f2f2;">
        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Client</th>
        <td style="padding: 8px; text-align: left; border: 1px solid #ddd;">${caseDetails["Client Name"]}</td>
      </tr>
      <tr>
        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Case ID</th>
        <td style="padding: 8px; text-align: left; border: 1px solid #ddd;">${caseDetails["Case ID"]}</td>
      </tr>
      <tr style="background-color: #f2f2f2;">
        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Case Type</th>
        <td style="padding: 8px; text-align: left; border: 1px solid #ddd;">${caseDetails["Case Type"]}</td>
      </tr>
      <tr>
        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Milestone</th>
        <td style="padding: 8px; text-align: left; border: 1px solid #ddd;">${milestone}</td>
      </tr>
      <tr style="background-color: #f2f2f2;">
        <th style="padding: 8px; text-align: left; border: 1px solid #ddd;">Deadline</th>
        <td style="padding: 8px; text-align: left; border: 1px solid #ddd; ${daysUntilDeadline <= 3 ? 'color: red; font-weight: bold;' : ''}">${formattedDeadline} (${daysUntilDeadline} days remaining)</td>
      </tr>
    </table>
    <p>Please ensure this milestone is completed on time.</p>
    <p><a href="${SpreadsheetApp.getActiveSpreadsheet().getUrl()}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">Open Case Management System</a></p>
    <p><i>This is an automated notification from your Case Management System.</i></p>
  `;
  
  // Send email
  try {
    GmailApp.sendEmail(assigneeEmail, subject, "", {
      htmlBody: htmlBody,
      name: "Case Management System",
      replyTo: configData["Admin Email"] || CONFIG.NOTIFICATION_EMAIL_FROM
    });
  } catch (error) {
    Logger.log(`Error sending email to ${assigneeEmail}: ${error.toString()}`);
  }
}

/**
 * Gets assignee email from config data
 */
function getAssigneeEmail(assignee, configData) {
  // Look for team member email in config
  const teamMemberKey = `Team_${assignee.replace(/\s+/g, "_")}_Email`;
  return configData[teamMemberKey] || null;
}

/**
 * Generates and sends weekly summary report
 */
function sendSummaryReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const milestonesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.MILESTONES);
  const configSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CONFIG);
  
  // Exit if any required sheet is missing
  if (!milestonesSheet || !configSheet) {
    Logger.log("Error: Required sheets not found");
    return;
  }
  
  // Get configuration data
  const configData = getConfigData(configSheet);
  
  // Get team members who should receive the summary report
  const teamEmails = [];
  for (const key in configData) {
    if (key.endsWith("_Email") && configData[key]) {
      teamEmails.push(configData[key]);
    }
  }
  
  if (teamEmails.length === 0) {
    Logger.log("No team emails found in configuration");
    return;
  }
  
  // Generate summary report
  const reportData = generateSummaryReport(milestonesSheet);
  
  // Format report as HTML
  const htmlReport = formatSummaryReportAsHtml(reportData);
  
  // Send report to each team member
  const subject = `Weekly Case Deadline Summary Report - ${Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "MMM dd, yyyy")}`;
  
  for (const email of teamEmails) {
    try {
      GmailApp.sendEmail(email, subject, "", {
        htmlBody: htmlReport,
        name: "Case Management System",
        replyTo: configData["Admin Email"] || CONFIG.NOTIFICATION_EMAIL_FROM
      });
      Logger.log(`Weekly summary sent to ${email}`);
    } catch (error) {
      Logger.log(`Error sending weekly summary to ${email}: ${error.toString()}`);
    }
  }
}

/**
 * Generates data for the summary report
 */
function generateSummaryReport(milestonesSheet) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const casesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CASES);
  
  // Get all milestone data
  const milestoneData = milestonesSheet.getDataRange().getValues();
  const headers = milestoneData[0];
  
  // Get indexes for important columns
  const caseIdIndex = headers.indexOf("Case ID");
  const milestoneIndex = headers.indexOf("Milestone");
  const deadlineIndex = headers.indexOf("Deadline");
  const completedIndex = headers.indexOf("Completed");
  const assigneeIndex = headers.indexOf("Assignee");
  
  // Prepare report data structure
  const reportData = {
    overdueItems: [],
    thisWeekItems: [],
    nextWeekItems: [],
    completedLastWeek: []
  };
  
  // Current date for comparison
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get date for one week from today
  const oneWeekFromToday = new Date(today);
  oneWeekFromToday.setDate(today.getDate() + 7);
  
  // Get date for two weeks from today
  const twoWeeksFromToday = new Date(today);
  twoWeeksFromToday.setDate(today.getDate() + 14);
  
  // Get date for one week ago
  const oneWeekAgo = new Date(today);
  oneWeekAgo.setDate(today.getDate() - 7);
  
  // Process each milestone row (skip header)
  for (let i = 1; i < milestoneData.length; i++) {
    const row = milestoneData[i];
    const caseId = row[caseIdIndex];
    const milestone = row[milestoneIndex];
    const deadline = row[deadlineIndex];
    const completed = row[completedIndex];
    const completedDate = completed instanceof Date ? completed : null;
    const assignee = row[assigneeIndex];
    
    // Skip if no valid deadline
    if (!(deadline instanceof Date) || isNaN(deadline.getTime())) {
      continue;
    }
    
    // Get case details
    const caseDetails = getCaseDetails(casesSheet, caseId);
    if (!caseDetails) {
      continue;
    }
    
    // Create report item
    const reportItem = {
      caseId: caseId,
      clientName: caseDetails["Client Name"],
      caseType: caseDetails["Case Type"],
      milestone: milestone,
      deadline: deadline,
      assignee: assignee
    };
    
    // Categorize the item based on status and deadline
    if (completedDate) {
      // If completed in the last week, add to completed list
      if (completedDate >= oneWeekAgo && completedDate <= today) {
        reportItem.completedDate = completedDate;
        reportData.completedLastWeek.push(reportItem);
      }
    } else {
      // Not completed yet
      if (deadline < today) {
        // Overdue
        reportItem.daysOverdue = Math.floor((today.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24));
        reportData.overdueItems.push(reportItem);
      } else if (deadline < oneWeekFromToday) {
        // Due this week
        reportItem.daysRemaining = Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        reportData.thisWeekItems.push(reportItem);
      } else if (deadline < twoWeeksFromToday) {
        // Due next week
        reportItem.daysRemaining = Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        reportData.nextWeekItems.push(reportItem);
      }
    }
  }
  
  // Sort the lists
  reportData.overdueItems.sort((a, b) => b.daysOverdue - a.daysOverdue); // Most overdue first
  reportData.thisWeekItems.sort((a, b) => a.daysRemaining - b.daysRemaining); // Soonest first
  reportData.nextWeekItems.sort((a, b) => a.daysRemaining - b.daysRemaining); // Soonest first
  reportData.completedLastWeek.sort((a, b) => b.completedDate - a.completedDate); // Most recent first
  
  return reportData;
}

/**
 * Formats summary report data as HTML
 */
function formatSummaryReportAsHtml(reportData) {
  // Common styles
  const styles = `
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; }
      h1 { color: #2c3e50; }
      h2 { color: #3498db; margin-top: 20px; }
      table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
      th, td { padding: 10px; border: 1px solid #ddd; text-align: left; }
      th { background-color: #f2f2f2; }
      .overdue { color: #e74c3c; font-weight: bold; }
      .today { color: #e67e22; font-weight: bold; }
      .soon { color: #f39c12; }
      .completed { color: #27ae60; }
      .header { padding: 20px; background-color: #3498db; color: white; }
      .summary-box { 
        margin-bottom: 20px;
        padding: 15px;
        border-radius: 5px;
        display: inline-block;
        margin-right: 10px;
        text-align: center;
        min-width: 150px;
      }
      .red-box { background-color: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; }
      .yellow-box { background-color: #fff3cd; border: 1px solid #ffeeba; color: #856404; }
      .green-box { background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; }
      .blue-box { background-color: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; }
      .summary-value { font-size: 24px; font-weight: bold; }
    </style>
  `;
  
  // Create summary boxes
  const summaryBoxes = `
    <div>
      <div class="summary-box red-box">
        <div>Overdue</div>
        <div class="summary-value">${reportData.overdueItems.length}</div>
      </div>
      <div class="summary-box yellow-box">
        <div>Due This Week</div>
        <div class="summary-value">${reportData.thisWeekItems.length}</div>
      </div>
      <div class="summary-box blue-box">
        <div>Due Next Week</div>
        <div class="summary-value">${reportData.nextWeekItems.length}</div>
      </div>
      <div class="summary-box green-box">
        <div>Completed Last Week</div>
        <div class="summary-value">${reportData.completedLastWeek.length}</div>
      </div>
    </div>
  `;
  
  // Build HTML for overdue items
  let overdueHtml = '';
  if (reportData.overdueItems.length > 0) {
    overdueHtml = `
      <h2>Overdue Items (${reportData.overdueItems.length})</h2>
      <table>
        <tr>
          <th>Client</th>
          <th>Case ID</th>
          <th>Case Type</th>
          <th>Milestone</th>
          <th>Deadline</th>
          <th>Days Overdue</th>
          <th>Assignee</th>
        </tr>
    `;
    
    for (const item of reportData.overdueItems) {
      const formattedDeadline = Utilities.formatDate(item.deadline, Session.getScriptTimeZone(), "MMM dd, yyyy");
      overdueHtml += `
        <tr>
          <td>${item.clientName}</td>
          <td>${item.caseId}</td>
          <td>${item.caseType}</td>
          <td>${item.milestone}</td>
          <td>${formattedDeadline}</td>
          <td class="overdue">${item.daysOverdue}</td>
          <td>${item.assignee}</td>
        </tr>
      `;
    }
    
    overdueHtml += `</table>`;
  } else {
    overdueHtml = `<h2>Overdue Items (0)</h2><p>No overdue items. Great job!</p>`;
  }
  
  // Build HTML for this week's items
  let thisWeekHtml = '';
  if (reportData.thisWeekItems.length > 0) {
    thisWeekHtml = `
      <h2>Due This Week (${reportData.thisWeekItems.length})</h2>
      <table>
        <tr>
          <th>Client</th>
          <th>Case ID</th>
          <th>Case Type</th>
          <th>Milestone</th>
          <th>Deadline</th>
          <th>Days Remaining</th>
          <th>Assignee</th>
        </tr>
    `;
    
    for (const item of reportData.thisWeekItems) {
      const formattedDeadline = Utilities.formatDate(item.deadline, Session.getScriptTimeZone(), "MMM dd, yyyy");
      const rowClass = item.daysRemaining === 0 ? 'today' : (item.daysRemaining <= 2 ? 'soon' : '');
      thisWeekHtml += `
        <tr>
          <td>${item.clientName}</td>
          <td>${item.caseId}</td>
          <td>${item.caseType}</td>
          <td>${item.milestone}</td>
          <td>${formattedDeadline}</td>
          <td class="${rowClass}">${item.daysRemaining === 0 ? 'TODAY' : item.daysRemaining}</td>
          <td>${item.assignee}</td>
        </tr>
      `;
    }
    
    thisWeekHtml += `</table>`;
  } else {
    thisWeekHtml = `<h2>Due This Week (0)</h2><p>No items due this week.</p>`;
  }
  
  // Build HTML for next week's items
  let nextWeekHtml = '';
  if (reportData.nextWeekItems.length > 0) {
    nextWeekHtml = `
      <h2>Due Next Week (${reportData.nextWeekItems.length})</h2>
      <table>
        <tr>
          <th>Client</th>
          <th>Case ID</th>
          <th>Case Type</th>
          <th>Milestone</th>
          <th>Deadline</th>
          <th>Days Remaining</th>
          <th>Assignee</th>
        </tr>
    `;
    
    for (const item of reportData.nextWeekItems) {
      const formattedDeadline = Utilities.formatDate(item.deadline, Session.getScriptTimeZone(), "MMM dd, yyyy");
      nextWeekHtml += `
        <tr>
          <td>${item.clientName}</td>
          <td>${item.caseId}</td>
          <td>${item.caseType}</td>
          <td>${item.milestone}</td>
          <td>${formattedDeadline}</td>
          <td>${item.daysRemaining}</td>
          <td>${item.assignee}</td>
        </tr>
      `;
    }
    
    nextWeekHtml += `</table>`;
  } else {
    nextWeekHtml = `<h2>Due Next Week (0)</h2><p>No items due next week.</p>`;
  }
  
  // Build HTML for completed items
  let completedHtml = '';
  if (reportData.completedLastWeek.length > 0) {
    completedHtml = `
      <h2>Completed Last Week (${reportData.completedLastWeek.length})</h2>
      <table>
        <tr>
          <th>Client</th>
          <th>Case ID</th>
          <th>Case Type</th>
          <th>Milestone</th>
          <th>Deadline</th>
          <th>Completed On</th>
          <th>Assignee</th>
        </tr>
    `;
    
    for (const item of reportData.completedLastWeek) {
      const formattedDeadline = Utilities.formatDate(item.deadline, Session.getScriptTimeZone(), "MMM dd, yyyy");
      const formattedCompleted = Utilities.formatDate(item.completedDate, Session.getScriptTimeZone(), "MMM dd, yyyy");
      completedHtml += `
        <tr>
          <td>${item.clientName}</td>
          <td>${item.caseId}</td>
          <td>${item.caseType}</td>
          <td>${item.milestone}</td>
          <td>${formattedDeadline}</td>
          <td class="completed">${formattedCompleted}</td>
          <td>${item.assignee}</td>
        </tr>
      `;
    }
    
    completedHtml += `</table>`;
  } else {
    completedHtml = `<h2>Completed Last Week (0)</h2><p>No items completed last week.</p>`;
  }
  
  // Combine all sections
  const htmlReport = `
    <html>
      <head>
        <title>Weekly Case Deadline Summary Report</title>
        ${styles}
      </head>
      <body>
        <div class="header">
          <h1>Weekly Case Deadline Summary Report</h1>
          <p>Generated on ${Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "EEEE, MMMM dd, yyyy")}</p>
        </div>
        
        ${summaryBoxes}
        
        ${overdueHtml}
        
        ${thisWeekHtml}
        
        ${nextWeekHtml}
        
        ${completedHtml}
        
        <p><a href="${SpreadsheetApp.getActiveSpreadsheet().getUrl()}">Open Case Management System</a></p>
        
        <p><i>This is an automated report from your Case Management System.</i></p>
      </body>
    </html>
  `;
  
  return htmlReport;
}

/**
 * Refreshes the dashboard with updated metrics and charts
 */
function refreshDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const dashboardSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.DASHBOARD);
  const milestonesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.MILESTONES);
  const casesSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CASES);
  
  // Exit if any required sheet is missing
  if (!dashboardSheet || !milestonesSheet || !casesSheet) {
    Logger.log("Error: Required sheets not found");
    return;
  }
  
  // Clear existing dashboard content
  dashboardSheet.clear();
  
  // Set up header
  dashboardSheet.getRange("A1:F1").merge();
  dashboardSheet.getRange("A1").setValue("CASE MANAGEMENT DASHBOARD");
  dashboardSheet.getRange("A1").setFontSize(18);
  dashboardSheet.getRange("A1").setFontWeight("bold");
  dashboardSheet.getRange("A1").setHorizontalAlignment("center");
  
  // Get current date
  const today = new Date();
  dashboardSheet.getRange("A2:F2").merge();
  dashboardSheet.getRange("A2").setValue("Last Updated: " + Utilities.formatDate(today, Session.getScriptTimeZone(), "MMMM dd, yyyy HH:mm"));
  dashboardSheet.getRange("A2").setHorizontalAlignment("center");
  dashboardSheet.getRange("A2").setFontStyle("italic");
  
  // Calculate metrics
  const metrics = calculateDashboardMetrics(milestonesSheet, casesSheet);
  
  // Add summary metrics
  dashboardSheet.getRange("A4").setValue("SUMMARY METRICS");
  dashboardSheet.getRange("A4").setFontWeight("bold");
  
  // Create metrics grid
  const metricLabels = [
    "Total Active Cases", 
    "Overdue Milestones",
    "Due Today",
    "Due This Week",
    "Completed Last Week",
    "On-time Completion Rate"
  ];
  
  const metricValues = [
    metrics.totalActiveCases,
    metrics.overdueCount,
    metrics.dueTodayCount,
    metrics.dueThisWeekCount,
    metrics.completedLastWeekCount,
    metrics.onTimeCompletionRate + "%"
  ];
  
  // Add metrics to dashboard
  for (let i = 0; i < metricLabels.length; i++) {
    const row = Math.floor(i / 3) * 2 + 5;
    const col = (i % 3) * 2 + 1;
    
    dashboardSheet.getRange(row, col).setValue(metricLabels[i]);
    dashboardSheet.getRange(row, col).setFontWeight("bold");
    
    dashboardSheet.getRange(row + 1, col).setValue(metricValues[i]);
    dashboardSheet.getRange(row + 1, col).setFontSize(16);
    
    // Add color coding based on metric
    if (metricLabels[i] === "Overdue Milestones" && metrics.overdueCount > 0) {
      dashboardSheet.getRange(row + 1, col).setFontColor("red");
    } else if (metricLabels[i] === "Due Today" && metrics.dueTodayCount > 0) {
      dashboardSheet.getRange(row + 1, col).setFontColor("orange");
    } else if (metricLabels[i] === "On-time Completion Rate") {
      if (parseFloat(metrics.onTimeCompletionRate) < 80) {
        dashboardSheet.getRange(row + 1, col).setFontColor("red");
      } else if (parseFloat(metrics.onTimeCompletionRate) < 90) {
        dashboardSheet.getRange(row + 1, col).setFontColor("orange");
      } else {
        dashboardSheet.getRange(row + 1, col).setFontColor("green");
      }
    }
  }
  
  // Add upcoming deadlines section
  dashboardSheet.getRange("A10").setValue("UPCOMING DEADLINES (NEXT 7 DAYS)");
  dashboardSheet.getRange("A10").setFontWeight("bold");
  
  // Add headers for upcoming deadlines table
  const deadlineHeaders = ["Client", "Case ID", "Case Type", "Milestone", "Deadline", "Days Left", "Assignee"];
  for (let i = 0; i < deadlineHeaders.length; i++) {
    dashboardSheet.getRange(11, i + 1).setValue(deadlineHeaders[i]);
    dashboardSheet.getRange(11, i + 1).setFontWeight("bold");
    dashboardSheet.getRange(11, i + 1).setBackground("#f2f2f2");
  }
  
  // Add upcoming deadlines data
  if (metrics.upcomingDeadlines.length > 0) {
    for (let i = 0; i < metrics.upcomingDeadlines.length; i++) {
      const item = metrics.upcomingDeadlines[i];
      const row = 12 + i;
      
      dashboardSheet.getRange(row, 1).setValue(item.clientName);
      dashboardSheet.getRange(row, 2).setValue(item.caseId);
      dashboardSheet.getRange(row, 3).setValue(item.caseType);
      dashboardSheet.getRange(row, 4).setValue(item.milestone);
      dashboardSheet.getRange(row, 5).setValue(item.deadline);
      dashboardSheet.getRange(row, 6).setValue(item.daysRemaining);
      dashboardSheet.getRange(row, 7).setValue(item.assignee);
      
      // Format days remaining with colors
      if (item.daysRemaining === 0) {
        dashboardSheet.getRange(row, 6).setFontColor("red");
        dashboardSheet.getRange(row, 6).setFontWeight("bold");
      } else if (item.daysRemaining <= 2) {
        dashboardSheet.getRange(row, 6).setFontColor("orange");
      }
    }
  } else {
    dashboardSheet.getRange(12, 1).setValue("No upcoming deadlines in the next 7 days");
    dashboardSheet.getRange("A12:G12").merge();
  }
  
  // Format the dashboard
  dashboardSheet.setColumnWidth(1, 150);
  dashboardSheet.setColumnWidth(2, 100);
  dashboardSheet.setColumnWidth(3, 120);
  dashboardSheet.setColumnWidth(4, 200);
  dashboardSheet.setColumnWidth(5, 100);
  dashboardSheet.setColumnWidth(6, 80);
  dashboardSheet.setColumnWidth(7, 120);
  
  // Add borders to tables
  const lastDeadlineRow = Math.max(12, 11 + metrics.upcomingDeadlines.length);
  dashboardSheet.getRange(11, 1, lastDeadlineRow - 10, 7).setBorder(
    true, true, true, true, true, true, 'black', SpreadsheetApp.BorderStyle.SOLID);
    
  // Add data validation for testing purposes
  // This helps when manually testing the sheet
  // In a real implementation, you'd want to add these to the actual data sheets
}

/**
 * Calculate metrics for the dashboard
 */
function calculateDashboardMetrics(milestonesSheet, casesSheet) {
  // Get all milestone data
  const milestoneData = milestonesSheet.getDataRange().getValues();
  const milestoneHeaders = milestoneData[0];
  
  // Get indexes for important columns
  const caseIdIndex = milestoneHeaders.indexOf("Case ID");
  const milestoneIndex = milestoneHeaders.indexOf("Milestone");
  const deadlineIndex = milestoneHeaders.indexOf("Deadline");
  const completedIndex = milestoneHeaders.indexOf("Completed");
  const assigneeIndex = milestoneHeaders.indexOf("Assignee");
  
  // Get all case data
  const caseData = casesSheet.getDataRange().getValues();
  const caseHeaders = caseData[0];
  const caseIdCaseIndex = caseHeaders.indexOf("Case ID");
  const caseStatusIndex = caseHeaders.indexOf("Status");
  
  // Current date for comparison
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get date for one week from today
  const oneWeekFromToday = new Date(today);
  oneWeekFromToday.setDate(today.getDate() + 7);
  
  // Get date for one week ago
  const oneWeekAgo = new Date(today);
  oneWeekAgo.setDate(today.getDate() - 7);
  
  // Initialize metrics
  const metrics = {
    totalActiveCases: 0,
    overdueCount: 0,
    dueTodayCount: 0,
    dueThisWeekCount: 0,
    completedLastWeekCount: 0,
    onTimeCompletions: 0,
    lateCompletions: 0,
    upcomingDeadlines: []
  };
  
  // Count active cases
  for (let i = 1; i < caseData.length; i++) {
    const status = caseData[i][caseStatusIndex];
    if (status && status.toLowerCase() === "active") {
      metrics.totalActiveCases++;
    }
  }
  
  // Process each milestone row (skip header)
  for (let i = 1; i < milestoneData.length; i++) {
    const row = milestoneData[i];
    const caseId = row[caseIdIndex];
    const milestone = row[milestoneIndex];
    const deadline = row[deadlineIndex];
    const completed = row[completedIndex];
    const completedDate = completed instanceof Date ? completed : null;
    const assignee = row[assigneeIndex];
    
    // Skip if no valid deadline
    if (!(deadline instanceof Date) || isNaN(deadline.getTime())) {
      continue;
    }
    
    // Get case details
    let clientName = "";
    let caseType = "";
    for (let j = 1; j < caseData.length; j++) {
      if (caseData[j][caseIdCaseIndex] === caseId) {
        clientName = caseData[j][caseHeaders.indexOf("Client Name")];
        caseType = caseData[j][caseHeaders.indexOf("Case Type")];
        break;
      }
    }
    
    if (completedDate) {
      // Track completion statistics
      if (completedDate <= deadline) {
        metrics.onTimeCompletions++;
      } else {
        metrics.lateCompletions++;
      }
      
      // Count completions in the last week
      if (completedDate >= oneWeekAgo && completedDate <= today) {
        metrics.completedLastWeekCount++;
      }
    } else {
      // Not completed yet
      if (deadline < today) {
        // Overdue
        metrics.overdueCount++;
      } else {
        // Calculate days until deadline
        const daysUntilDeadline = Math.floor((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        // Due today
        if (daysUntilDeadline === 0) {
          metrics.dueTodayCount++;
        }
        
        // Due this week (including today)
        if (daysUntilDeadline <= 7) {
          metrics.dueThisWeekCount++;
          
          // Add to upcoming deadlines
          metrics.upcomingDeadlines.push({
            clientName: clientName,
            caseId: caseId,
            caseType: caseType,
            milestone: milestone,
            deadline: deadline,
            daysRemaining: daysUntilDeadline,
            assignee: assignee
          });
        }
      }
    }
  }
  
  // Calculate on-time completion rate
  const totalCompletions = metrics.onTimeCompletions + metrics.lateCompletions;
  metrics.onTimeCompletionRate = totalCompletions > 0 
    ? Math.round((metrics.onTimeCompletions / totalCompletions) * 100)
    : 100; // If no completions, assume 100%
  
  // Sort upcoming deadlines by days remaining
  metrics.upcomingDeadlines.sort((a, b) => a.daysRemaining - b.daysRemaining);
  
  return metrics;
}

/**
 * Shows configuration dialog to set up system settings
 */
function showConfigurationDialog() {
  // Create and display a dialog UI
  const html = HtmlService.createHtmlOutput(`
    <html>
      <head>
        <base target="_top">
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .form-group { margin-bottom: 15px; }
          label { display: block; margin-bottom: 5px; font-weight: bold; }
          input[type=text], input[type=email], select { width: 100%; padding: 8px; box-sizing: border-box; }
          .button { background-color: #4285F4; color: white; padding: 10px 15px; border: none; cursor: pointer; }
        </style>
      </head>
      <body>
        <h2>Case Management System Configuration</h2>
        <p>Update your system settings below:</p>
        
        <form id="configForm">
          <div class="form-group">
            <label for="adminEmail">Admin Email:</label>
            <input type="email" id="adminEmail" name="adminEmail" placeholder="admin@example.com" required>
          </div>
          
          <h3>Notification Settings</h3>
          <div class="form-group">
            <label>Deadline Warning Days (comma separated):</label>
            <input type="text" id="warningDays" name="warningDays" placeholder="7, 3, 1" value="7, 3, 1">
          </div>
          
          <h3>Team Members</h3>
          <div id="teamMembers">
            <div class="form-group team-member">
              <label>Team Member Name:</label>
              <input type="text" name="teamName[]" placeholder="John Doe">
              <label>Email:</label>
              <input type="email" name="teamEmail[]" placeholder="john@example.com">
            </div>
          </div>
          
          <button type="button" id="addMember" class="button">+ Add Team Member</button>
          <br><br>
          
          <input type="submit" value="Save Configuration" class="button">
        </form>
        
        <script>
          // Add more team member fields
          document.getElementById('addMember').addEventListener('click', function() {
            var div = document.createElement('div');
            div.className = 'form-group team-member';
            div.innerHTML = \`
              <label>Team Member Name:</label>
              <input type="text" name="teamName[]" placeholder="John Doe">
              <label>Email:</label>
              <input type="email" name="teamEmail[]" placeholder="john@example.com">
            \`;
            document.getElementById('teamMembers').appendChild(div);
          });
          
          // Form submission
          document.getElementById('configForm').addEventListener('submit', function(e) {
            e.preventDefault();
            var formData = new FormData(this);
            var data = {
              adminEmail: formData.get('adminEmail'),
              warningDays: formData.get('warningDays'),
              team: []
            };
            
            // Get all team members
            var teamNames = formData.getAll('teamName[]');
            var teamEmails = formData.getAll('teamEmail[]');
            
            for (var i = 0; i < teamNames.length; i++) {
              if (teamNames[i] && teamEmails[i]) {
                data.team.push({
                  name: teamNames[i],
                  email: teamEmails[i]
                });
              }
            }
            
            // Send data back to server
            google.script.run
              .withSuccessHandler(function() {
                alert('Configuration saved successfully!');
                google.script.host.close();
              })
              .withFailureHandler(function(error) {
                alert('Error: ' + error.message);
              })
              .saveConfiguration(data);
          });
        </script>
      </body>
    </html>
  `)
  .setWidth(500)
  .setHeight(600)
  .setTitle('Case Management System Configuration');
  
  SpreadsheetApp.getUi().showModalDialog(html, 'Configuration');
}

/**
 * Saves configuration data from dialog to Configuration sheet
 */
function saveConfiguration(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const configSheet = ss.getSheetByName(CONFIG.SHEET_NAMES.CONFIG);
  
  if (!configSheet) {
    throw new Error('Configuration sheet not found');
  }
  
  // Clear existing config
  configSheet.clear();
  
  // Set headers
  configSheet.getRange('A1:B1').setValues([['Setting', 'Value']]);
  configSheet.getRange('A1:B1').setFontWeight('bold');
  
  // Add basic config
  const configRows = [
    ['Admin Email', data.adminEmail],
    ['Warning Days', data.warningDays]
  ];
  
  // Add team members
  data.team.forEach(function(member, index) {
    configRows.push([`Team_${member.name.replace(/\s+/g, '_')}_Email`, member.email]);
  });
  
  // Write to sheet
  if (configRows.length > 0) {
    configSheet.getRange(2, 1, configRows.length, 2).setValues(configRows);
  }
  
  // Format the sheet
  configSheet.autoResizeColumns(1, 2);
}
