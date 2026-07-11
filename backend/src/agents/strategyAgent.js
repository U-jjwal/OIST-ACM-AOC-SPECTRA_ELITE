import { BaseAgent } from './baseAgent.js';

/**
 * StrategyAgent - Provides strategic recommendations and action plans
 */
export class StrategyAgent extends BaseAgent {
  constructor() {
    super('StrategyAgent', 'Generates strategic recommendations based on campaign data');
  }

  async analyze(data) {
    this.clearInsights();

    this.analyzePortfolioBalance(data);
    this.analyzeCompetitivePosition(data);
    this.generateStrategicPlan(data);

    return {
      agent: this.name,
      insights: this.getInsights(),
      strategy: this.buildStrategyFramework(data)
    };
  }

  analyzePortfolioBalance(data) {
    const types = {};
    data.forEach(c => {
      const type = c.campaign_type || 'Unknown';
      if (!types[type]) types[type] = { count: 0, spend: 0, conversions: 0 };
      types[type].count++;
      types[type].spend += c.cost || 0;
      types[type].conversions += c.conversions || 0;
    });

    const typeEntries = Object.entries(types);
    if (typeEntries.length === 1) {
      this.addInsight('strategy', 'warning', 'Single Channel Risk',
        `All campaigns are ${typeEntries[0][0]} type. This creates dependency risk.`,
        'Diversify into Display, Video, or Shopping campaigns to build multi-channel presence.');
    }
  }

  analyzeCompetitivePosition(data) {
    const avgCPC = this.getAverage(data, 'avg_cpc');
    const avgCTR = this.getAverage(data, 'ctr');

    if (avgCPC > 3 && avgCTR < 3) {
      this.addInsight('strategy', 'warning', 'High Competition Indicators',
        `High avg CPC (${this.formatCurrency(avgCPC)}) with moderate CTR suggests competitive pressure.`,
        'Focus on long-tail keywords, improve Quality Score, and consider audience targeting refinements.');
    }
  }

  generateStrategicPlan(data) {
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);

    if (totalConversions > 50 && totalSpend > 1000) {
      this.addInsight('strategy', 'info', 'Ready for Smart Bidding',
        `With ${totalConversions} conversions and sufficient data, consider switching to automated bidding.`,
        'Test Target CPA or Target ROAS bidding on your best campaigns first.');
    }
  }

  buildStrategyFramework(data) {
    const totalSpend = data.reduce((s, c) => s + (c.cost || 0), 0);
    const totalConversions = data.reduce((s, c) => s + (c.conversions || 0), 0);
    const avgCPA = this.safeDivide(totalSpend, totalConversions);

    return {
      currentState: {
        totalSpend,
        totalConversions,
        avgCPA,
        activeCampaigns: data.filter(c => c.campaign_state === 'ENABLED').length,
        totalCampaigns: data.length
      },
      recommendations: this.getInsights().map(i => i.recommendation),
      priority: avgCPA > 30 ? 'cost_reduction' : 'growth'
    };
  }
}
