import { BaseAgent } from './baseAgent.js';

/**
 * OpportunityAgent - Identifies growth opportunities and untapped potential
 */
export class OpportunityAgent extends BaseAgent {
  constructor() {
    super('OpportunityAgent', 'Identifies growth opportunities in campaign data');
  }

  async analyze(data) {
    this.clearInsights();

    this.findScalingOpportunities(data);
    this.findUntappedPotential(data);
    this.findBudgetOpportunities(data);

    return {
      agent: this.name,
      insights: this.getInsights()
    };
  }

  findScalingOpportunities(data) {
    // Find campaigns with good CPA that could handle more budget
    const avgCPA = this.getAverage(data, 'cost_per_conv');
    const scalable = data.filter(c =>
      (c.cost_per_conv || 0) < avgCPA * 0.8 &&
      (c.conversions || 0) > 5 &&
      (c.conv_rate || 0) > 3
    );

    scalable.forEach(c => {
      this.addInsight('opportunity', 'success', `Scale: ${c.campaign}`,
        `CPA of ${this.formatCurrency(c.cost_per_conv)} is well below average (${this.formatCurrency(avgCPA)}) with strong ${this.formatPercentage(c.conv_rate)} conversion rate.`,
        `Test a 20-30% budget increase on ${c.campaign} while monitoring CPA.`);
    });
  }

  findUntappedPotential(data) {
    // High impression share loss campaigns
    const highImpLowClick = data.filter(c =>
      (c.impressions || 0) > 10000 && (c.ctr || 0) < 1
    );

    highImpLowClick.forEach(c => {
      this.addInsight('opportunity', 'info', `Untapped: ${c.campaign}`,
        `${c.campaign} has ${(c.impressions || 0).toLocaleString()} impressions but only ${this.formatPercentage(c.ctr)} CTR.`,
        'Test new ad copy variations and review keyword match types.');
    });
  }

  findBudgetOpportunities(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const typeCosts = {};
    data.forEach(c => {
      const type = c.campaign_type || 'Unknown';
      if (!typeCosts[type]) typeCosts[type] = { cost: 0, conversions: 0 };
      typeCosts[type].cost += c.cost || 0;
      typeCosts[type].conversions += c.conversions || 0;
    });

    Object.entries(typeCosts).forEach(([type, stats]) => {
      const cpa = this.safeDivide(stats.cost, stats.conversions);
      const budgetShare = this.safeDivide(stats.cost, totalSpend) * 100;
      if (cpa > 0 && budgetShare > 40) {
        this.addInsight('opportunity', 'info', `Budget Concentration: ${type}`,
          `${type} campaigns consume ${budgetShare.toFixed(0)}% of budget at ${this.formatCurrency(cpa)} CPA.`,
          'Consider diversifying spend across campaign types to reduce risk.');
      }
    });
  }
}
