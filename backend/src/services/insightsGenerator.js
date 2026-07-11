import { analyzeCampaignPerformance } from './campaignAnalyzer.js';
import { generateRecommendations } from './recommendationEngine.js';

export const generateCompleteAnalysis = async (data) => {
  const performanceInsights = await analyzeCampaignPerformance(data);
  const recommendations = await generateRecommendations(data, performanceInsights);
  
  const stats = calculateBasicStats(data);
  
  return {
    statistics: stats,
    performanceInsights,
    recommendations,
    timestamp: new Date()
  };
};

const calculateBasicStats = (data) => {
  const totalClicks = data.reduce((sum, row) => sum + (row.clicks || 0), 0);
  const totalImpressions = data.reduce((sum, row) => sum + (row.impressions || 0), 0);
  const totalCost = data.reduce((sum, row) => sum + (row.cost || 0), 0);
  const totalConversions = data.reduce((sum, row) => sum + (row.conversions || 0), 0);
  const totalViewthrough = data.reduce((sum, row) => sum + (row.viewthrough_conv || 0), 0);
  
  const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const avgCPC = totalClicks > 0 ? totalCost / totalClicks : 0;
  const avgConvRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;
  const avgCPA = totalConversions > 0 ? totalCost / totalConversions : 0;
  
  // Campaign type breakdown
  const campaignTypes = {};
  data.forEach(row => {
    const type = row.campaign_type || 'Unknown';
    if (!campaignTypes[type]) {
      campaignTypes[type] = { cost: 0, conversions: 0, clicks: 0, impressions: 0, campaigns: 0 };
    }
    campaignTypes[type].cost += row.cost || 0;
    campaignTypes[type].conversions += row.conversions || 0;
    campaignTypes[type].clicks += row.clicks || 0;
    campaignTypes[type].impressions += row.impressions || 0;
    campaignTypes[type].campaigns++;
  });
  
  return {
    totalClicks,
    totalImpressions,
    totalCost,
    totalConversions,
    totalViewthrough,
    avgCTR,
    avgCPC,
    avgConvRate,
    avgCPA,
    campaignCount: data.length,
    campaignTypes
  };
};
