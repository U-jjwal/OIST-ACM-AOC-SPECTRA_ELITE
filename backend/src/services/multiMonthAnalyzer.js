export class MultiMonthAnalyzer {
  constructor() {
    this.monthlyData = [];
  }

  addMonthlyData(data, monthName) {
    // Calculate summary using CORRECT formulas
    const summary = this.calculateMonthlySummary(data);
    this.monthlyData.push({
      month: monthName,
      data: data,
      summary: summary
    });
  }

  calculateMonthlySummary(data) {
    // Calculate TOTALS first (not averages)
    const totalSpend = data.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (parseFloat(c.conversions) || 0), 0);
    const totalClicks = data.reduce((sum, c) => sum + (parseFloat(c.clicks) || 0), 0);
    const totalImpressions = data.reduce((sum, c) => sum + (parseFloat(c.impressions) || 0), 0);
    
    // CORRECT CPA: Total Spend / Total Conversions
    const avgCPA = totalConversions > 0 ? totalSpend / totalConversions : 0;
    
    // CORRECT CTR: (Total Clicks / Total Impressions) * 100
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    
    // CORRECT Conversion Rate: (Total Conversions / Total Clicks) * 100
    const avgConvRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;
    
    // Average CPC: Total Spend / Total Clicks
    const avgCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;
    
    return {
      totalSpend: totalSpend,
      totalConversions: totalConversions,
      totalClicks: totalClicks,
      totalImpressions: totalImpressions,
      avgCPA: avgCPA,
      avgCTR: avgCTR,
      avgConvRate: avgConvRate,
      avgCPC: avgCPC,
      campaignCount: data.length
    };
  }

  calculateTrends() {
    if (this.monthlyData.length < 2) {
      return { error: "Need at least 2 months of data for trend analysis" };
    }

    const trends = {
      spend: this.calculateMetricTrend('totalSpend'),
      conversions: this.calculateMetricTrend('totalConversions'),
      cpa: this.calculateMetricTrend('avgCPA'),
      ctr: this.calculateMetricTrend('avgCTR'),
      convRate: this.calculateMetricTrend('avgConvRate'),
      clicks: this.calculateMetricTrend('totalClicks'),
      impressions: this.calculateMetricTrend('totalImpressions')
    };

    return {
      trends,
      summary: this.generateTrendSummary(trends),
      direction: this.assessOverallDirection(trends),
      recommendations: this.generateTrendRecommendations(trends)
    };
  }

  calculateMetricTrend(metric) {
    const values = this.monthlyData.map(m => m.summary[metric]);
    const changes = [];
    
    for (let i = 1; i < values.length; i++) {
      let percentChange = 0;
      if (values[i-1] !== 0) {
        percentChange = ((values[i] - values[i-1]) / Math.abs(values[i-1])) * 100;
      }
      changes.push({
        from: values[i-1],
        to: values[i],
        percentChange: percentChange,
        direction: percentChange > 0 ? 'up' : (percentChange < 0 ? 'down' : 'flat'),
        absoluteChange: values[i] - values[i-1]
      });
    }

    // Calculate 3-month moving average if enough data
    let movingAverage = null;
    if (values.length >= 3) {
      const last3 = values.slice(-3);
      movingAverage = last3.reduce((a, b) => a + b, 0) / 3;
    }

    return {
      values,
      monthOverMonth: changes,
      average: values.reduce((a, b) => a + b, 0) / values.length,
      trend: this.determineTrend(changes),
      movingAverage,
      forecast: this.forecastNextMonth(values),
      firstValue: values[0],
      lastValue: values[values.length - 1],
      totalChange: values[values.length - 1] - values[0],
      totalPercentChange: values[0] !== 0 ? ((values[values.length - 1] - values[0]) / values[0]) * 100 : 0
    };
  }

  determineTrend(changes) {
    if (changes.length < 2) return 'insufficient_data';
    
    // Look at last 3 months for trend
    const recentChanges = changes.slice(-3);
    const upCount = recentChanges.filter(c => c.percentChange > 5).length;
    const downCount = recentChanges.filter(c => c.percentChange < -5).length;
    
    if (upCount >= 2) return 'increasing';
    if (downCount >= 2) return 'decreasing';
    return 'stable';
  }

  forecastNextMonth(values) {
    if (values.length < 2) return null;
    
    const n = values.length;
    const indices = Array.from({ length: n }, (_, i) => i);
    
    const sumX = indices.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
    const sumX2 = indices.reduce((sum, x) => sum + x * x, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    const nextValue = slope * n + intercept;
    
    return {
      predictedValue: Math.max(0, nextValue),
      confidence: this.calculateConfidence(values),
      method: "Linear regression"
    };
  }

  calculateConfidence(values) {
    if (values.length >= 6) return 'high';
    if (values.length >= 3) return 'medium';
    return 'low';
  }

  generateTrendSummary(trends) {
    const summaries = [];
    
    // CPA trend
    if (trends.cpa.trend === 'increasing') {
      summaries.push(`⚠️ CPA is INCREASING (${trends.cpa.totalPercentChange.toFixed(1)}% overall) - cost efficiency is getting worse`);
    } else if (trends.cpa.trend === 'decreasing') {
      summaries.push(`✅ CPA is DECREASING (${Math.abs(trends.cpa.totalPercentChange).toFixed(1)}% overall) - becoming more efficient!`);
    }
    
    // Conversions trend
    if (trends.conversions.trend === 'increasing') {
      summaries.push(`📈 Conversions are INCREASING (${trends.conversions.totalPercentChange.toFixed(1)}% overall)`);
    } else if (trends.conversions.trend === 'decreasing') {
      summaries.push(`⚠️ Conversions are DECREASING (${Math.abs(trends.conversions.totalPercentChange).toFixed(1)}% overall) - investigate!`);
    }
    
    // CTR trend
    if (trends.ctr.trend === 'decreasing') {
      summaries.push(`⚠️ CTR is dropping (${Math.abs(trends.ctr.totalPercentChange).toFixed(1)}% overall) - ad fatigue or relevance issues`);
    } else if (trends.ctr.trend === 'increasing') {
      summaries.push(`✅ CTR is improving (${trends.ctr.totalPercentChange.toFixed(1)}% overall) - ads are resonating better`);
    }
    
    // Spend trend
    if (trends.spend.trend === 'increasing' && trends.conversions.trend === 'increasing') {
      summaries.push(`💰 Spend and conversions both increasing - scaling effectively`);
    } else if (trends.spend.trend === 'increasing' && trends.conversions.trend !== 'increasing') {
      summaries.push(`⚠️ Spend increasing but conversions not keeping up - efficiency dropping`);
    }
    
    return summaries;
  }

  assessOverallDirection(trends) {
    let score = 0;
    
    // Positive trends (good)
    if (trends.cpa.trend === 'decreasing') score += 3;
    if (trends.conversions.trend === 'increasing') score += 3;
    if (trends.ctr.trend === 'increasing') score += 2;
    if (trends.convRate.trend === 'increasing') score += 1;
    
    // Negative trends (bad)
    if (trends.cpa.trend === 'increasing') score -= 3;
    if (trends.conversions.trend === 'decreasing') score -= 3;
    if (trends.ctr.trend === 'decreasing') score -= 2;
    if (trends.convRate.trend === 'decreasing') score -= 1;
    
    // Also check if spend is growing efficiently
    if (trends.spend.trend === 'increasing' && trends.conversions.trend === 'increasing') {
      const spendGrowth = Math.abs(trends.spend.totalPercentChange);
      const convGrowth = Math.abs(trends.conversions.totalPercentChange);
      if (convGrowth > spendGrowth) score += 2;
      else if (convGrowth < spendGrowth) score -= 1;
    }
    
    if (score >= 4) return 'strongly_positive';
    if (score >= 1) return 'slightly_positive';
    if (score >= -2) return 'slightly_negative';
    return 'strongly_negative';
  }

  generateTrendRecommendations(trends) {
    const recommendations = [];
    
    // CPA trend recommendations
    if (trends.cpa.trend === 'increasing') {
      const lastChange = trends.cpa.monthOverMonth[trends.cpa.monthOverMonth.length - 1];
      recommendations.push({
        priority: 'high',
        title: 'Rising CPA - Immediate Action Required',
        description: `CPA has increased ${Math.abs(lastChange?.percentChange || 0).toFixed(1)}% last month ($${lastChange?.from?.toFixed(2)} → $${lastChange?.to?.toFixed(2)})`,
        actions: [
          'Review search terms report for irrelevant clicks',
          'Check if competitors entered your keywords',
          'Analyze landing page conversion rates',
          'Pause high-CPA keywords/campaigns',
          'Review audience targeting for efficiency'
        ]
      });
    }
    
    // Conversion trend recommendations
    if (trends.conversions.trend === 'decreasing') {
      const lastChange = trends.conversions.monthOverMonth[trends.conversions.monthOverMonth.length - 1];
      recommendations.push({
        priority: 'high',
        title: 'Declining Conversions - Investigate',
        description: `Conversions dropped ${Math.abs(lastChange?.percentChange || 0).toFixed(1)}% last month`,
        actions: [
          'Check if conversion tracking is working properly',
          'Review website uptime and performance metrics',
          'Analyze checkout funnel for drop-offs',
          'Test forms and CTAs on landing pages',
          'Review competitor activity and market changes'
        ]
      });
    }
    
    // CTR trend recommendations
    if (trends.ctr.trend === 'decreasing') {
      const lastChange = trends.ctr.monthOverMonth[trends.ctr.monthOverMonth.length - 1];
      recommendations.push({
        priority: 'medium',
        title: 'CTR Declining - Ad Fatigue Possible',
        description: `CTR dropped ${Math.abs(lastChange?.percentChange || 0).toFixed(1)}% last month`,
        actions: [
          'Refresh ad copy with new headlines and descriptions',
          'Test different calls-to-action',
          'Review ad scheduling and device targeting',
          'Check auction insights for new competitors',
          'Add new ad extensions (sitelinks, callouts, etc.)'
        ]
      });
    }
    
    // Positive trends to scale
    if (trends.conversions.trend === 'increasing' && trends.cpa.trend === 'decreasing') {
      recommendations.push({
        priority: 'high',
        title: 'WINNING FORMULA! Scale aggressively',
        description: `Conversions up ${trends.conversions.totalPercentChange.toFixed(1)}% AND CPA down ${Math.abs(trends.cpa.totalPercentChange).toFixed(1)}% - best case scenario`,
        actions: [
          'Increase budget by 30-40% immediately',
          'Expand to new keywords and targeting options',
          'Create lookalike audiences from recent converters',
          'Scale winning campaigns and ad groups',
          'Test new creative variations while momentum is strong'
        ]
      });
    }
    
    // Efficiency warning
    if (trends.spend.trend === 'increasing' && trends.conversions.trend !== 'increasing') {
      recommendations.push({
        priority: 'high',
        title: 'Efficiency Declining',
        description: `Spend increased ${trends.spend.totalPercentChange.toFixed(1)}% but conversions ${trends.conversions.totalPercentChange > 0 ? 'increased only' : 'decreased'} ${Math.abs(trends.conversions.totalPercentChange).toFixed(1)}%`,
        actions: [
          'Review top spending campaigns for efficiency',
          'Pause or reduce budget on low-ROI campaigns',
          'Implement bid caps on expensive keywords',
          'Review automated bidding strategies',
          'Check for click fraud or invalid traffic'
        ]
      });
    }
    
    return recommendations;
  }

  findSeasonalPatterns() {
    if (this.monthlyData.length < 3) return null;
    
    const monthlyPerformance = this.monthlyData.map((m, idx) => ({
      month: m.month,
      conversions: m.summary.totalConversions,
      spend: m.summary.totalSpend,
      cpa: m.summary.avgCPA,
      ctr: m.summary.avgCTR,
      efficiency: m.summary.totalConversions / m.summary.totalSpend
    }));
    
    // Find best and worst months
    const sortedByConversions = [...monthlyPerformance].sort((a,b) => b.conversions - a.conversions);
    const sortedByEfficiency = [...monthlyPerformance].sort((a,b) => b.efficiency - a.efficiency);
    const sortedByCPA = [...monthlyPerformance].sort((a,b) => a.cpa - b.cpa);
    
    return {
      bestMonthForConversions: sortedByConversions[0],
      worstMonthForConversions: sortedByConversions[sortedByConversions.length-1],
      bestMonthForEfficiency: sortedByEfficiency[0],
      bestMonthForCPA: sortedByCPA[0],
      pattern: this.identifyPattern(monthlyPerformance),
      recommendation: this.getSeasonalRecommendation(sortedByConversions[0].month)
    };
  }

  identifyPattern(monthlyData) {
    // Simple pattern detection based on month names
    const months = monthlyData.map(m => m.month?.toLowerCase() || '');
    
    const hasDecember = months.some(m => m.includes('dec'));
    const hasNovember = months.some(m => m.includes('nov'));
    const hasOctober = months.some(m => m.includes('oct'));
    const hasSummer = months.some(m => m.includes('jun') || m.includes('jul') || m.includes('aug'));
    
    if (hasDecember || hasNovember || hasOctober) {
      const q4Months = monthlyData.filter(m => {
        const name = m.month?.toLowerCase() || '';
        return name.includes('dec') || name.includes('nov') || name.includes('oct');
      });
      if (q4Months.length > 0 && q4Months[0].conversions > monthlyData.reduce((sum, m) => sum + m.conversions, 0) / monthlyData.length * 1.5) {
        return 'Q4 peak (holiday season) - conversions spike in Oct-Dec';
      }
    }
    
    if (hasSummer) {
      const summerMonths = monthlyData.filter(m => {
        const name = m.month?.toLowerCase() || '';
        return name.includes('jun') || name.includes('jul') || name.includes('aug');
      });
      if (summerMonths.length > 0 && summerMonths[0].conversions > monthlyData.reduce((sum, m) => sum + m.conversions, 0) / monthlyData.length * 1.3) {
        return 'Summer peak - higher conversions in June-August';
      }
    }
    
    return 'No strong seasonal pattern detected';
  }

  getSeasonalRecommendation(bestMonth) {
    const monthName = bestMonth?.toLowerCase() || '';
    
    if (monthName.includes('dec') || monthName.includes('nov')) {
      return "Your best performance is in Q4. Start planning holiday campaigns in September, increase budgets 50% in October, and maximize spend in November-December.";
    }
    if (monthName.includes('jun') || monthName.includes('jul') || monthName.includes('aug')) {
      return "Summer months show strongest performance. Increase budgets in May to capture early summer traffic, and run seasonal promotions June-August.";
    }
    if (monthName.includes('jan') || monthName.includes('feb')) {
      return "Q1 shows strong performance. Consider post-holiday promotions and New Year campaigns to capitalize on this momentum.";
    }
    return `Your best month is ${bestMonth}. Analyze what made this month successful and replicate those strategies in other months.`;
  }

  compareCampaignPerformanceOverTime() {
    const campaignTracking = {};
    
    this.monthlyData.forEach(monthData => {
      monthData.data.forEach(campaign => {
        const name = campaign.campaign;
        if (!campaignTracking[name]) {
          campaignTracking[name] = [];
        }
        campaignTracking[name].push({
          month: monthData.month,
          cpa: parseFloat(campaign.cost_per_conv) || 0,
          conversions: parseInt(campaign.conversions) || 0,
          spend: parseFloat(campaign.cost) || 0,
          ctr: parseFloat(campaign.ctr) || 0,
          clicks: parseInt(campaign.clicks) || 0,
          impressions: parseInt(campaign.impressions) || 0
        });
      });
    });
    
    const improving = [];
    const worsening = [];
    const stable = [];
    
    for (const [name, history] of Object.entries(campaignTracking)) {
      if (history.length < 2) continue;
      
      // Need at least 10 conversions to be statistically relevant
      const totalConversions = history.reduce((sum, h) => sum + h.conversions, 0);
      if (totalConversions < 10) continue;
      
      const firstValid = history.find(h => h.cpa > 0);
      const lastValid = history.slice().reverse().find(h => h.cpa > 0);
      
      if (!firstValid || !lastValid || firstValid === lastValid) continue;
      
      const firstCPA = firstValid.cpa;
      const lastCPA = lastValid.cpa;
      
      if (firstCPA === 0) continue;
      
      const percentChange = ((lastCPA - firstCPA) / firstCPA) * 100;
      
      if (percentChange < -15) {
        improving.push({ 
          name, 
          improvement: Math.abs(percentChange).toFixed(1), 
          history,
          firstCPA,
          lastCPA
        });
      } else if (percentChange > 20) {
        worsening.push({ 
          name, 
          decline: percentChange.toFixed(1), 
          history,
          firstCPA,
          lastCPA
        });
      } else {
        stable.push({ name, change: percentChange.toFixed(1) });
      }
    }
    
    return { 
      improving: improving.sort((a,b) => parseFloat(b.improvement) - parseFloat(a.improvement)),
      worsening: worsening.sort((a,b) => parseFloat(b.decline) - parseFloat(a.decline)),
      stable: stable.slice(0, 5)
    };
  }

  getOverallSummary() {
    if (this.monthlyData.length === 0) return null;
    
    const firstMonth = this.monthlyData[0];
    const lastMonth = this.monthlyData[this.monthlyData.length - 1];
    
    const spendChange = firstMonth.summary.totalSpend !== 0 ? ((lastMonth.summary.totalSpend - firstMonth.summary.totalSpend) / firstMonth.summary.totalSpend) * 100 : 0;
    const convChange = firstMonth.summary.totalConversions !== 0 ? ((lastMonth.summary.totalConversions - firstMonth.summary.totalConversions) / firstMonth.summary.totalConversions) * 100 : 0;
    const cpaChange = firstMonth.summary.avgCPA !== 0 ? ((lastMonth.summary.avgCPA - firstMonth.summary.avgCPA) / firstMonth.summary.avgCPA) * 100 : 0;
    
    return {
      firstMonth: firstMonth.month,
      lastMonth: lastMonth.month,
      spendChange: spendChange,
      conversionsChange: convChange,
      cpaChange: cpaChange,
      totalSpend: this.monthlyData.reduce((sum, m) => sum + m.summary.totalSpend, 0),
      totalConversions: this.monthlyData.reduce((sum, m) => sum + m.summary.totalConversions, 0),
      averageCPA: this.monthlyData.reduce((sum, m) => sum + m.summary.avgCPA, 0) / this.monthlyData.length
    };
  }
}
