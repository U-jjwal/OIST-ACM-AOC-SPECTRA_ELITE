import { BaseAgent } from './baseAgent.js';

/**
 * PerformanceAgent - Analyzes campaign performance metrics
 * Identifies top/bottom performers, trends, and anomalies
 */
export class PerformanceAgent extends BaseAgent {
  constructor() {
    super('PerformanceAgent', 'Analyzes campaign performance metrics and identifies trends');
  }

  async analyze(data) {
    this.clearInsights();

    const metrics = this.calculateMetrics(data);
    this.analyzeOverallHealth(metrics);
    this.identifyAnomalies(data, metrics);
    this.analyzeTrends(data);

    return {
      agent: this.name,
      metrics,
      insights: this.getInsights()
    };
  }

  calculateMetrics(data) {
    const totalSpend = data.reduce((sum, r) => sum + (r.cost || 0), 0);
    const totalClicks = data.reduce((sum, r) => sum + (r.clicks || 0), 0);
    const totalImpressions = data.reduce((sum, r) => sum + (r.impressions || 0), 0);
    const totalConversions = data.reduce((sum, r) => sum + (r.conversions || 0), 0);

    return {
      totalSpend,
      totalClicks,
      totalImpressions,
      totalConversions,
      overallCTR: this.safeDivide(totalClicks, totalImpressions) * 100,
      overallCPC: this.safeDivide(totalSpend, totalClicks),
      overallCPA: this.safeDivide(totalSpend, totalConversions),
      overallConvRate: this.safeDivide(totalConversions, totalClicks) * 100,
      roas: this.safeDivide(totalConversions * 50, totalSpend) // Estimated ROAS
    };
  }

  analyzeOverallHealth(metrics) {
    if (metrics.overallCTR < 2) {
      this.addInsight('performance', 'warning', 'Low Overall CTR',
        `Overall CTR is ${this.formatPercentage(metrics.overallCTR)}, below the 2% benchmark.`,
        'Review ad copy relevance and targeting settings across all campaigns.');
    }

    if (metrics.overallConvRate < 3) {
      this.addInsight('performance', 'warning', 'Low Conversion Rate',
        `Overall conversion rate is ${this.formatPercentage(metrics.overallConvRate)}.`,
        'Audit landing pages and ensure alignment between ad messaging and landing page content.');
    }

    if (metrics.overallCPA > 50) {
      this.addInsight('performance', 'critical', 'High Cost Per Acquisition',
        `Average CPA is ${this.formatCurrency(metrics.overallCPA)}, which may not be sustainable.`,
        'Focus budget on best-performing campaigns and pause high-CPA campaigns.');
    }
  }

  identifyAnomalies(data, metrics) {
    data.forEach(campaign => {
      const cpa = campaign.cost_per_conv || 0;
      if (cpa > metrics.overallCPA * 2 && campaign.conversions > 0) {
        this.addInsight('anomaly', 'critical', `Anomaly: ${campaign.campaign}`,
          `CPA of ${this.formatCurrency(cpa)} is ${(cpa / metrics.overallCPA).toFixed(1)}x the account average.`,
          `Consider pausing or restructuring ${campaign.campaign}.`);
      }
    });
  }

  analyzeTrends(data) {
    // Group by date if available
    const dateGroups = {};
    data.forEach(row => {
      if (row.date) {
        if (!dateGroups[row.date]) dateGroups[row.date] = [];
        dateGroups[row.date].push(row);
      }
    });

    const dates = Object.keys(dateGroups).sort();
    if (dates.length > 1) {
      const firstDay = dateGroups[dates[0]];
      const lastDay = dateGroups[dates[dates.length - 1]];
      const firstDaySpend = firstDay.reduce((s, r) => s + (r.cost || 0), 0);
      const lastDaySpend = lastDay.reduce((s, r) => s + (r.cost || 0), 0);

      if (lastDaySpend > firstDaySpend * 1.3) {
        this.addInsight('trend', 'info', 'Increasing Spend Trend',
          `Spend has increased from ${this.formatCurrency(firstDaySpend)} to ${this.formatCurrency(lastDaySpend)}.`,
          'Ensure conversions are scaling proportionally with increased spend.');
      }
    }
  }
}
