export const analyzeCampaignPerformance = async (data) => {
  const campaigns = data.map(row => ({
    name: row.campaign,
    type: row.campaign_type,
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    avgCpc: row.avg_cpc || 0,
    cost: row.cost || 0,
    conversions: row.conversions || 0,
    viewthrough: row.viewthrough_conv || 0,
    costPerConv: row.cost_per_conv || 0,
    convRate: row.conv_rate || 0,
    state: row.campaign_state
  }));
  
  const avgCPA = campaigns.reduce((sum, c) => sum + (c.costPerConv || 0), 0) / campaigns.length;
  const avgCTR = campaigns.reduce((sum, c) => sum + (c.ctr || 0), 0) / campaigns.length;
  const avgConvRate = campaigns.reduce((sum, c) => sum + (c.convRate || 0), 0) / campaigns.length;
  
  const underperformers = campaigns.filter(c => 
    (c.costPerConv > avgCPA * 1.5 && c.conversions > 0) ||
    (c.ctr < avgCTR * 0.5 && c.impressions > 1000) ||
    (c.convRate < avgConvRate * 0.5 && c.clicks > 100)
  );
  
  const topPerformers = campaigns.filter(c => 
    (c.costPerConv < avgCPA * 0.7 && c.conversions > 5) ||
    (c.ctr > avgCTR * 1.5 && c.impressions > 5000) ||
    (c.convRate > avgConvRate * 1.5 && c.conversions > 10)
  );
  
  const wastedSpend = underperformers.reduce((sum, c) => sum + c.cost, 0);
  
  return {
    campaigns: campaigns.map(c => ({
      ...c,
      performanceScore: calculatePerformanceScore(c, avgCPA, avgCTR, avgConvRate)
    })),
    underperformers: underperformers.map(c => ({
      name: c.name,
      reason: getUnderperformerReason(c, avgCPA, avgCTR, avgConvRate),
      wastedSpend: c.cost
    })),
    topPerformers: topPerformers.map(c => ({
      name: c.name,
      reason: getTopPerformerReason(c, avgCPA, avgCTR, avgConvRate)
    })),
    wastedSpend,
    benchmarks: { avgCPA, avgCTR, avgConvRate },
    criticalIssues: underperformers.slice(0, 3).map(c => 
      `${c.name}: ${getUnderperformerReason(c, avgCPA, avgCTR, avgConvRate)}`
    ),
    keyRecommendations: generateKeyRecommendations(underperformers, topPerformers)
  };
};

const calculatePerformanceScore = (campaign, avgCPA, avgCTR, avgConvRate) => {
  let score = 50;
  
  if (campaign.convRate > avgConvRate) score += 15;
  else if (campaign.convRate < avgConvRate * 0.5) score -= 15;
  
  if (campaign.costPerConv < avgCPA) score += 20;
  else if (campaign.costPerConv > avgCPA * 1.5) score -= 20;
  
  if (campaign.ctr > avgCTR) score += 15;
  else if (campaign.ctr < avgCTR * 0.5) score -= 15;
  
  return Math.min(100, Math.max(0, score));
};

const getUnderperformerReason = (campaign, avgCPA, avgCTR, avgConvRate) => {
  if (campaign.costPerConv > avgCPA * 1.5) {
    return `CPA is ${(campaign.costPerConv / avgCPA).toFixed(1)}x higher than average`;
  }
  if (campaign.ctr < avgCTR * 0.5) {
    return `CTR is ${(avgCTR / campaign.ctr).toFixed(1)}x lower than average`;
  }
  if (campaign.convRate < avgConvRate * 0.5) {
    return `Conversion rate is ${(avgConvRate / campaign.convRate).toFixed(1)}x lower than average`;
  }
  return "Multiple metrics below benchmarks";
};

const getTopPerformerReason = (campaign, avgCPA, avgCTR, avgConvRate) => {
  if (campaign.costPerConv < avgCPA * 0.7) {
    return `Exceptional CPA at $${campaign.costPerConv.toFixed(2)} vs avg $${avgCPA.toFixed(2)}`;
  }
  if (campaign.ctr > avgCTR * 1.5) {
    return `Outstanding CTR at ${campaign.ctr}% vs avg ${avgCTR}%`;
  }
  if (campaign.convRate > avgConvRate * 1.5) {
    return `Excellent conversion rate at ${campaign.convRate}% vs avg ${avgConvRate}%`;
  }
  return "Strong performance across multiple metrics";
};

const generateKeyRecommendations = (underperformers, topPerformers) => {
  const recommendations = [];
  
  if (underperformers.length > 0) {
    recommendations.push(`Review and optimize ${underperformers.slice(0, 2).map(u => u.name).join(', ')}`);
  }
  
  if (topPerformers.length > 0) {
    recommendations.push(`Increase budget on ${topPerformers[0].name} by 20-30%`);
  }
  
  if (recommendations.length === 0) {
    recommendations.push("Continue monitoring performance and test new ad creatives");
  }
  
  return recommendations;
};
