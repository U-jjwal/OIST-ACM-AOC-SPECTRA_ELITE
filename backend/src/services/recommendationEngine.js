export const generateRecommendations = async (data, insights) => {
  const recommendations = [];
  
  // Budget reallocation
  const campaignsByEfficiency = [...data]
    .filter(c => c.conversions > 0 && c.cost > 0)
    .sort((a, b) => (b.conversions / b.cost) - (a.conversions / a.cost));
  
  if (campaignsByEfficiency.length > 1) {
    const topPerformer = campaignsByEfficiency[0];
    const worstPerformer = campaignsByEfficiency[campaignsByEfficiency.length - 1];
    const efficiencyRatio = worstPerformer.conversions > 0
      ? ((topPerformer.conversions / topPerformer.cost) / (worstPerformer.conversions / worstPerformer.cost) * 100).toFixed(0)
      : 'N/A';
    
    recommendations.push({
      type: "budget_reallocation",
      priority: "high",
      title: "Shift budget to high-efficiency campaigns",
      description: `${topPerformer.campaign} is ${efficiencyRatio}% more efficient than the lowest performer.`,
      action: `Increase ${topPerformer.campaign} budget by 25% and reduce lowest performer by 15%`,
      expectedImpact: `Could increase total conversions by 15-20% without increasing total spend`
    });
  }
  
  // CTR improvement
  const lowCTRCampaigns = data
    .filter(c => c.ctr < 1.5 && c.impressions > 5000)
    .sort((a, b) => b.impressions - a.impressions);
  
  if (lowCTRCampaigns.length > 0) {
    recommendations.push({
      type: "creative_optimization",
      priority: "medium",
      title: "Improve ad relevance for high-impression campaigns",
      description: `${lowCTRCampaigns[0].campaign} has ${lowCTRCampaigns[0].impressions.toLocaleString()} impressions but only ${lowCTRCampaigns[0].ctr}% CTR.`,
      action: "Test 3 new ad variations with stronger headlines and CTAs",
      expectedImpact: `Could generate ${Math.floor(lowCTRCampaigns[0].impressions * 0.01)} additional clicks`
    });
  }
  
  // CPA optimization
  const highCPACampaigns = data
    .filter(c => c.cost_per_conv > insights.benchmarks.avgCPA * 1.5 && c.conversions > 5)
    .sort((a, b) => b.cost_per_conv - a.cost_per_conv);
  
  if (highCPACampaigns.length > 0) {
    recommendations.push({
      type: "cost_optimization",
      priority: "critical",
      title: "Reduce CPA on expensive campaigns",
      description: `${highCPACampaigns[0].campaign} has CPA $${highCPACampaigns[0].cost_per_conv?.toFixed(2)} vs target $${insights.benchmarks.avgCPA?.toFixed(2)}`,
      action: "Review search terms, add negative keywords, and adjust bids",
      expectedImpact: `Could save $${(highCPACampaigns[0].cost * 0.3).toFixed(2)} monthly`
    });
  }
  
  // Conversion rate optimization
  const highTrafficLowConversion = data
    .filter(c => c.clicks > 500 && c.conv_rate < 2)
    .sort((a, b) => b.clicks - a.clicks);
  
  if (highTrafficLowConversion.length > 0) {
    recommendations.push({
      type: "conversion_optimization",
      priority: "high",
      title: "Fix landing page experience for high-traffic campaigns",
      description: `${highTrafficLowConversion[0].campaign} gets ${highTrafficLowConversion[0].clicks} clicks but only ${highTrafficLowConversion[0].conv_rate}% conversion rate.`,
      action: "A/B test landing pages, improve page speed, and align messaging with ad copy",
      expectedImpact: `Could increase conversions by ${Math.floor(highTrafficLowConversion[0].clicks * 0.02)} per period`
    });
  }
  
  // Paused campaign check
  const pausedCampaigns = data.filter(c => 
    c.campaign_state && c.campaign_state.toUpperCase() !== 'ENABLED'
  );
  
  if (pausedCampaigns.length > 0) {
    recommendations.push({
      type: "campaign_management",
      priority: "low",
      title: "Review paused campaigns",
      description: `${pausedCampaigns.length} campaigns are currently paused.`,
      action: "Evaluate if paused campaigns should be reactivated with new strategies or permanently removed",
      expectedImpact: "Clean account structure and potential recovery of missed opportunities"
    });
  }
  
  // Viewthrough conversion opportunity
  const highViewthroughCampaigns = data
    .filter(c => (c.viewthrough_conv || 0) > (c.conversions || 0) * 0.5)
    .sort((a, b) => (b.viewthrough_conv || 0) - (a.viewthrough_conv || 0));
  
  if (highViewthroughCampaigns.length > 0) {
    recommendations.push({
      type: "attribution_optimization",
      priority: "medium",
      title: "Leverage view-through conversion data",
      description: `${highViewthroughCampaigns[0].campaign} has significant view-through conversions (${highViewthroughCampaigns[0].viewthrough_conv}).`,
      action: "Consider data-driven attribution models and increase display/video investment",
      expectedImpact: "More accurate ROI measurement and better budget allocation"
    });
  }
  
  return recommendations.sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return (priorityOrder[a.priority] || 3) - (priorityOrder[b.priority] || 3);
  });
};
