/**
 * BaseAgent - Abstract base class for all AI agents
 * Provides common functionality for data analysis agents
 */
export class BaseAgent {
  constructor(name, description) {
    this.name = name;
    this.description = description;
    this.insights = [];
  }

  /**
   * Analyze data and return insights
   * @param {Array} data - Campaign data rows
   * @returns {Object} Analysis results
   */
  async analyze(data) {
    throw new Error('analyze() must be implemented by subclass');
  }

  /**
   * Calculate a metric safely, handling division by zero
   */
  safeDivide(numerator, denominator, defaultValue = 0) {
    if (!denominator || denominator === 0) return defaultValue;
    return numerator / denominator;
  }

  /**
   * Get the average of a field across all data rows
   */
  getAverage(data, field) {
    const values = data.map(row => row[field] || 0).filter(v => v > 0);
    if (values.length === 0) return 0;
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  }

  /**
   * Get the median of a field across all data rows
   */
  getMedian(data, field) {
    const values = data.map(row => row[field] || 0).filter(v => v > 0).sort((a, b) => a - b);
    if (values.length === 0) return 0;
    const mid = Math.floor(values.length / 2);
    return values.length % 2 !== 0 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  }

  /**
   * Format currency values
   */
  formatCurrency(value) {
    return `$${(value || 0).toFixed(2)}`;
  }

  /**
   * Format percentage values
   */
  formatPercentage(value) {
    return `${(value || 0).toFixed(2)}%`;
  }

  /**
   * Add an insight to the agent's findings
   */
  addInsight(type, severity, title, description, recommendation) {
    this.insights.push({
      agent: this.name,
      type,
      severity, // 'critical', 'warning', 'info', 'success'
      title,
      description,
      recommendation,
      timestamp: new Date()
    });
  }

  /**
   * Get all insights collected by this agent
   */
  getInsights() {
    return this.insights;
  }

  /**
   * Clear collected insights
   */
  clearInsights() {
    this.insights = [];
  }
}
