/**
 * AI Integration Module for Case Management System
 * Uses Google's Gemini API (Free tier)
 */

// Replace with your API key when testing - DO NOT submit with a real API key
const SAMPLE_API_KEY = "PLACEHOLDER_API_KEY"; 

/**
 * Generate email content using Gemini AI
 * @param {Object} params - Parameters for email generation
 * @return {String} Generated email content
 */
function generateEmailWithAI(params) {
  // This is a sample implementation - in a real system, you would use the actual Gemini API
  
  // Sample prompt for email generation
  const prompt = `
Generate a professional email notification for a legal case deadline with the following parameters:
- Recipient role: ${params.recipientRole}
- Days until deadline: ${params.daysUntilDeadline}
- Case type: ${params.caseType}
- Client: ${params.clientName}
- Milestone: ${params.milestone}
- Deadline date: ${params.deadlineFormatted}
- Required action: ${params.requiredAction}

The tone should be ${params.daysUntilDeadline <= 1 ? 'urgent' : 
                     params.daysUntilDeadline <= 3 ? 'important' : 'informative'} 
based on the deadline proximity.
Include a clear subject line and professional closing.
`;

  try {
    // In a real implementation, this would call the Gemini API
    // const generatedContent = callGeminiAPI(prompt);
    
    // For demonstration purposes, we'll use a template-based approach
    // This simulates what the AI would generate
    const generatedContent = generateEmailFromTemplate(params);
    
    // Log AI usage for transparency
    logAIUsage('email_generation', prompt, generatedContent);
    
    // Validate the generated content
    if (!validateEmailContent(generatedContent)) {
      // Fall back to template if validation fails
      return generateEmailFromTemplate(params);
    }
    
    return generatedContent;
  } catch (error) {
    console.error('Error generating email with AI: ' + error);
    // Fall back to template-based email
    return generateEmailFromTemplate(params);
  }
}

/**
 * Generate case status summary using Gemini AI
 * @param {Object} caseData - All case details and milestones
 * @return {String} Generated case summary
 */
function generateCaseSummaryWithAI(caseData) {
  // Sample prompt for case summary
  const prompt = `
Generate a concise case status summary based on the following information:
- Case type: ${caseData.caseType}
- Case opened: ${caseData.startDate}
- Current status: ${caseData.status}
- Completed milestones: ${formatMilestones(caseData.completedMilestones)}
- Pending milestones: ${formatMilestones(caseData.pendingMilestones)}
- Recent notes: ${caseData.recentNotes}

The summary should:
1. Be no more than 3 paragraphs
2. Highlight key progress points
3. Note any urgent upcoming deadlines
4. Maintain a professional tone
`;

  try {
    // In a real implementation, this would call the Gemini API
    // const summary = callGeminiAPI(prompt);
    
    // For demonstration, return a sample summary
    const summary = generateSampleSummary(caseData);
    
    // Log AI usage
    logAIUsage('case_summary', prompt, summary);
    
    // Validate summary
    if (!validateSummaryContent(summary)) {
      return generateFallbackSummary(caseData);
    }
    
    return summary;
  } catch (error) {
    console.error('Error generating summary with AI: ' + error);
    return generateFallbackSummary(caseData);
  }
}

/**
 * Assess deadline risk using AI
 * @param {Object} milestone - Milestone to assess
 * @param {Object} context - Additional context data
 * @return {Object} Risk assessment
 */
function assessDeadlineRiskWithAI(milestone, context) {
  // Sample prompt for risk assessment
  const prompt = `
Analyze the risk level for the following milestone deadline:
- Milestone: ${milestone.description}
- Case type: ${context.caseType}
- Deadline: ${milestone.deadlineFormatted}
- Assignee: ${milestone.assignee}
- Assignee's current workload: ${context.assigneeWorkload} active milestones
- Historical on-time completion rate for this assignee: ${context.assigneeCompletionRate}%
- Historical on-time completion rate for similar milestones: ${context.similarMilestonesCompletionRate}%

Provide a risk assessment (High/Medium/Low) with a brief justification.
`;

  try {
    // In a real implementation, this would call the Gemini API
    // const assessment = callGeminiAPI(prompt);
    
    // For demonstration, generate a sample risk assessment
    const assessment = generateSampleRiskAssessment(milestone, context);
    
    // Log AI usage
    logAIUsage('risk_assessment', prompt, assessment);
    
    return assessment;
  } catch (error) {
    console.error('Error assessing risk with AI: ' + error);
    // Fall back to rule-based assessment
    return generateRuleBasedRiskAssessment(milestone, context);
  }
}

/**
 * Call to Gemini API (implementation would go here in a real system)
 * @param {String} prompt - The prompt to send to the AI
 * @return {String} AI response
 */
function callGeminiAPI(prompt) {
  // This is a placeholder function that would be implemented with actual API calls
  // In a real implementation, you would use the Google API Client Library or UrlFetchApp
  
  // Example implementation with UrlFetchApp:
  /*
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.0-pro:generateContent';
  
  const payload = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      temperature: 0.2,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 1024,
    }
  };
  
  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': JSON.stringify(payload),
    'headers': {
      'Authorization': 'Bearer ' + SAMPLE_API_KEY
    }
  };
  
  const response = UrlFetchApp.fetch(url, options);
  const responseData = JSON.parse(response.getContentText());
  
  return responseData.candidates[0].content.parts[0].text;
  */
  
  // For this demo, we'll return a placeholder
  return "This would be the AI-generated text in a real implementation.";
}

/**
 * Log AI usage for transparency and tracking
 * @param {String} usageType - The type of AI usage
 * @param {String} prompt - The prompt sent to the AI
 * @param {String} response - The AI's response
 */
function logAIUsage(usageType, prompt, response) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let logSheet = ss.getSheetByName("AI_Usage_Log");
  
  // Create log sheet if it doesn't exist
  if (!logSheet) {
    logSheet = ss.insertSheet("AI_Usage_Log");
    logSheet.appendRow(["Timestamp", "Usage Type", "Prompt", "Response"]);
    logSheet.hideSheet(); // Hide for cleanliness
  }
  
  // Log the usage
  logSheet.appendRow([
    new Date(), 
    usageType,
    prompt.substring(0, 1000), // Limit size to avoid overflow
    response.substring(0, 1000) // Limit size to avoid overflow
  ]);
}

/**
 * Validate AI-generated email content
 * @param {String} content - The generated email content
 * @return {Boolean} Whether the content passes validation
 */
function validateEmailContent(content) {
  // Simple validation to ensure email has minimum required components
  const hasSubject = content.toLowerCase().includes("subject:");
  const hasGreeting = /dear|hello|hi/i.test(content);
  const hasMilestone = /milestone|deadline|due date/i.test(content);
  const hasSignature = /regards|sincerely|thank|best/i.test(content);
  
  return hasSubject && hasGreeting && hasMilestone && hasSignature;
}

/**
 * Validate AI-generated summary content
 * @param {String} content - The generated summary
 * @return {Boolean} Whether the content passes validation
 */
function validateSummaryContent(summary) {
  // Check summary meets basic requirements
  const maxParagraphs = 3;
  const paragraphs = summary.split("\n\n").filter(p => p.trim().length > 0);
  
  const isRightLength = paragraphs.length <= maxParagraphs;
  const mentionsCase = /case|client|matter/i.test(summary);
  const mentionsProgress = /progress|complete|finish|done/i.test(summary);
  
  return isRightLength && mentionsCase && mentionsProgress;
}

/**
 * Format milestones for AI prompt
 * @param {Array} milestones - Array of milestone objects
 * @return {String} Formatted milestone string
 */
function formatMilestones(milestones) {
  if (!milestones || milestones.length === 0) {
    return "None";
  }
  
  return milestones
    .map(m => `${m.description} (${m.date})`)
    .join(", ");
}

/**
 * Generate email from template as fallback
 * @param {Object} params - Parameters for email template
 * @return {String} Generated email from template
 */
function generateEmailFromTemplate(params) {
  let urgency, subjectPrefix;
  
  if (params.daysUntilDeadline <= 1) {
    urgency = "URGENT";
    subjectPrefix = "URGENT: ";
  } else if (params.daysUntilDeadline <= 3) {
    urgency = "Important";
    subjectPrefix = "";
  } else {
    urgency = "Reminder";
    subjectPrefix = "";
  }
  
  const daysText = params.daysUntilDeadline === 0 ? "TODAY" : 
                   params.daysUntilDeadline === 1 ? "TOMORROW" : 
                   `in ${params.daysUntilDeadline} days`;
  
  const subject = `${subjectPrefix}${params.milestone} due ${daysText} for ${params.clientName} (${params.caseType})`;
  
  const body = `Subject: ${subject}

Dear ${params.recipientRole},

This is a ${urgency.toLowerCase()} reminder about an upcoming deadline for one of your cases:

Case Details:
- Client: ${params.clientName}
- Case Type: ${params.caseType}
- Milestone: ${params.milestone}
- Deadline: ${params.deadlineFormatted} (${daysText})
- Required Action: ${params.requiredAction}

Please ensure this milestone is completed on time.

Best regards,
Case Management System`;

  return body;
}

/**
 * Generate a sample case summary (fallback method)
 * @param {Object} caseData - All case details
 * @return {String} Generated case summary
 */
function generateSampleSummary(caseData) {
  // Basic template-based summary as fallback
  const pendingMilestonesCount = caseData.pendingMilestones ? 
    caseData.pendingMilestones.length : 0;
  
  const completedMilestonesCount = caseData.completedMilestones ? 
    caseData.completedMilestones.length : 0;
  
  // Find next deadline
  let nextDeadline = "None";
  if (pendingMilestonesCount > 0) {
    const nextMilestone = caseData.pendingMilestones[0];
    nextDeadline = `${nextMilestone.description} due on ${nextMilestone.date}`;
  }
  
  return `Case Status Summary for ${caseData.clientName} (${caseData.caseType})
  
This ${caseData.caseType} case opened on ${caseData.startDate} is currently ${caseData.status.toLowerCase()}. To date, ${completedMilestonesCount} milestone(s) have been completed, with ${pendingMilestonesCount} milestone(s) remaining. ${completedMilestonesCount > 0 ? `Most recently, we completed ${caseData.completedMilestones[0].description}.` : ''}

Next steps include ${nextDeadline}. ${caseData.recentNotes}`;
}

/**
 * Generate fallback summary when AI fails
 * @param {Object} caseData - All case details
 * @return {String} Generated summary
 */
function generateFallbackSummary(caseData) {
  // Simplified version of generateSampleSummary
  return `Case ${caseData.caseId} (${caseData.caseType}) for ${caseData.clientName} is ${caseData.status.toLowerCase()}. Started on ${caseData.startDate}. Next deadline: ${caseData.pendingMilestones && caseData.pendingMilestones.length > 0 ? caseData.pendingMilestones[0].description : 'None'}.`;
}

/**
 * Generate a sample risk assessment
 * @param {Object} milestone - The milestone to assess
 * @param {Object} context - Additional context
 * @return {Object} Risk assessment
 */
function generateSampleRiskAssessment(milestone, context) {
  // Simple rule-based risk assessment as a fallback/demo
  let riskLevel = "Medium";
  let justification = "";
  
  // Rule-based logic
  if (context.assigneeWorkload > 10) {
    riskLevel = "High";
    justification = "High workload for assignee increases risk.";
  } else if (context.assigneeCompletionRate < 75) {
    riskLevel = "High";
    justification = "Assignee has lower historical completion rate.";
  } else if (context.similarMilestonesCompletionRate < 80) {
    riskLevel = "Medium";
    justification = "This type of milestone has moderate completion success.";
  } else if (context.assigneeCompletionRate > 90 && context.assigneeWorkload < 5) {
    riskLevel = "Low";
    justification = "Assignee has excellent completion rate and manageable workload.";
  }
  
  return {
    milestone: milestone.description,
    risk: riskLevel,
    justification: justification,
    mitigationSuggestions: generateMitigationSuggestions(riskLevel)
  };
}

/**
 * Generate rule-based risk assessment
 * @param {Object} milestone - The milestone to assess
 * @param {Object} context - Additional context
 * @return {Object} Risk assessment
 */
function generateRuleBasedRiskAssessment(milestone, context) {
  // Simplified logic for demonstration
  let risk = "Medium";
  
  if (context.assigneeWorkload > 10 || context.assigneeCompletionRate < 70) {
    risk = "High";
  } else if (context.assigneeCompletionRate > 90 && context.assigneeWorkload < 5) {
    risk = "Low";
  }
  
  return {
    milestone: milestone.description,
    risk: risk,
    justification: "Based on assignee workload and historical performance.",
    mitigationSuggestions: generateMitigationSuggestions(risk)
  };
}

/**
 * Generate suggestions to mitigate risks
 * @param {String} riskLevel - The risk level
 * @return {Array} List of suggestions
 */
function generateMitigationSuggestions(riskLevel) {
  const suggestions = {
    "High": [
      "Consider reassigning to a team member with lower workload",
      "Schedule daily check-ins to monitor progress",
      "Break down the milestone into smaller tasks",
      "Allocate additional resources to support completion"
    ],
    "Medium": [
      "Schedule a mid-point check-in before the deadline",
      "Ensure all prerequisites are completed",
      "Review similar past milestones for potential issues"
    ],
    "Low": [
      "Standard monitoring is sufficient",
      "Include in weekly progress review"
    ]
  };
  
  return suggestions[riskLevel] || suggestions["Medium"];
}
