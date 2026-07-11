/**
 * Formatters - Output formatting utilities for the Google Ads AI Agent
 */

/**
 * Format currency value
 */
export const formatCurrency = (value, currency = 'USD') => {
  if (value === null || value === undefined || isNaN(value)) return '$0.00';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
};

/**
 * Format percentage value
 */
export const formatPercentage = (value, decimals = 2) => {
  if (value === null || value === undefined || isNaN(value)) return '0.00%';
  return `${parseFloat(value).toFixed(decimals)}%`;
};

/**
 * Format large numbers with commas
 */
export const formatNumber = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '0';
  return new Intl.NumberFormat('en-US').format(value);
};

/**
 * Format large numbers into compact form (1.2K, 3.5M, etc.)
 */
export const formatCompact = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '0';
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
};

/**
 * Format date to readable string
 */
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateString;
  }
};

/**
 * Format priority level to display text and color
 */
export const formatPriority = (priority) => {
  const priorities = {
    critical: { label: '🔴 Critical', color: '#ef4444' },
    high: { label: '🟠 High', color: '#f97316' },
    medium: { label: '🟡 Medium', color: '#eab308' },
    low: { label: '🟢 Low', color: '#22c55e' }
  };
  return priorities[priority] || priorities.medium;
};

/**
 * Format performance score to grade
 */
export const formatPerformanceGrade = (score) => {
  if (score >= 90) return { grade: 'A+', color: '#22c55e' };
  if (score >= 80) return { grade: 'A', color: '#22c55e' };
  if (score >= 70) return { grade: 'B', color: '#84cc16' };
  if (score >= 60) return { grade: 'C', color: '#eab308' };
  if (score >= 50) return { grade: 'D', color: '#f97316' };
  return { grade: 'F', color: '#ef4444' };
};
