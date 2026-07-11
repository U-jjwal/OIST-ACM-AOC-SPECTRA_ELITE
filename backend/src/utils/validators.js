/**
 * Validators - Input validation utilities for the Google Ads AI Agent
 */

/**
 * Validate uploaded file data has required columns
 */
export const validateCampaignData = (data) => {
  if (!Array.isArray(data) || data.length === 0) {
    return { valid: false, error: 'No data provided or data is not an array' };
  }

  const requiredFields = ['campaign'];
  const recommendedFields = ['clicks', 'impressions', 'cost', 'conversions'];
  
  const firstRow = data[0];
  const keys = Object.keys(firstRow);
  
  const missingRequired = requiredFields.filter(f => !keys.includes(f));
  if (missingRequired.length > 0) {
    return { valid: false, error: `Missing required fields: ${missingRequired.join(', ')}` };
  }

  const missingRecommended = recommendedFields.filter(f => !keys.includes(f));
  const warnings = missingRecommended.length > 0
    ? [`Missing recommended fields: ${missingRecommended.join(', ')}. Analysis may be limited.`]
    : [];

  return { valid: true, warnings, columns: keys, rowCount: data.length };
};

/**
 * Validate question input for chat
 */
export const validateQuestion = (question) => {
  if (!question || typeof question !== 'string') {
    return { valid: false, error: 'Question must be a non-empty string' };
  }
  if (question.trim().length < 3) {
    return { valid: false, error: 'Question is too short' };
  }
  if (question.length > 2000) {
    return { valid: false, error: 'Question is too long (max 2000 characters)' };
  }
  return { valid: true };
};

/**
 * Validate session ID format
 */
export const validateSessionId = (sessionId) => {
  if (!sessionId || typeof sessionId !== 'string') {
    return { valid: false, error: 'Invalid session ID' };
  }
  return { valid: true };
};

/**
 * Validate file type
 */
export const validateFileType = (filename) => {
  const allowedExtensions = ['csv', 'xlsx', 'xls'];
  const extension = filename.split('.').pop().toLowerCase();
  return allowedExtensions.includes(extension);
};
