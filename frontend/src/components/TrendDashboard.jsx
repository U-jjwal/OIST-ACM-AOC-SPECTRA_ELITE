import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Calendar, Target, Zap, BarChart3, MessageCircle, Download, AlertCircle } from 'lucide-react';

const TrendDashboard = ({ analysis, onReset }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!analysis) {
    return <div className="error-state">No analysis data available</div>;
  }

  // Extract data safely with fallbacks
  const {
    trends = {},
    seasonalPatterns = null,
    campaignComparison = {},
    monthlySummaries = [],
    llmTrendAnalysis = '',
    currentMonthAnalysis = {},
    sessionId = null,
    monthsAnalyzed = 0,
    overallSummary = {}
  } = analysis;

  // ========== FIX: Calculate COMBINED totals across ALL months ==========
  const combinedTotals = {
    totalSpend: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalSpend || 0), 0),
    totalConversions: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalConversions || 0), 0),
    totalClicks: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalClicks || 0), 0),
    totalImpressions: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalImpressions || 0), 0),
    campaignCount: monthlySummaries.length > 0 ? monthlySummaries[0]?.summary?.campaignCount || 0 : 0,
    // Calculate AVERAGE CPA across all months (total spend / total conversions)
    avgCPA: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalSpend || 0), 0) / 
            (monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalConversions || 0), 0) || 1),
    // Calculate AVERAGE CTR across all months (total clicks / total impressions * 100)
    avgCTR: (monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalClicks || 0), 0) /
            (monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalImpressions || 0), 0) || 1)) * 100,
    // Average CPC across all months
    avgCPC: monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalSpend || 0), 0) /
            (monthlySummaries.reduce((sum, m) => sum + (m.summary?.totalClicks || 0), 0) || 1)
  };

  // Also calculate per-month averages for other displays
  const monthlyAverages = {
    avgCPA: combinedTotals.avgCPA,
    avgCTR: combinedTotals.avgCTR,
    avgCPC: combinedTotals.avgCPC
  };

  // For backward compatibility, also provide month-over-month change data
  const firstMonth = monthlySummaries[0];
  const lastMonth = monthlySummaries[monthlySummaries.length - 1];
  const monthOverMonthChange = {
    spendChange: firstMonth && lastMonth ? 
      ((lastMonth.summary?.totalSpend - firstMonth.summary?.totalSpend) / (firstMonth.summary?.totalSpend || 1)) * 100 : 0,
    conversionsChange: firstMonth && lastMonth ?
      ((lastMonth.summary?.totalConversions - firstMonth.summary?.totalConversions) / (firstMonth.summary?.totalConversions || 1)) * 100 : 0,
    cpaChange: firstMonth && lastMonth ?
      ((lastMonth.summary?.avgCPA - firstMonth.summary?.avgCPA) / (firstMonth.summary?.avgCPA || 1)) * 100 : 0
  };

  // Safe trends object
  const safeTrends = trends.trends || {
    cpa: { trend: 'stable', monthOverMonth: [], totalPercentChange: 0 },
    conversions: { trend: 'stable', monthOverMonth: [], totalPercentChange: 0 },
    ctr: { trend: 'stable', monthOverMonth: [], totalPercentChange: 0 }
  };

  const handleAskQuestion = async () => {
    if (!chatQuestion.trim()) return;
    setIsLoading(true);
    try {
      const endpoint = monthsAnalyzed > 1 ? '/api/analysis/ask-trend' : '/api/analysis/ask';
      const body = monthsAnalyzed > 1 
        ? { question: chatQuestion, sessionId }
        : { question: chatQuestion, data: currentMonthAnalysis?.rawData || [] };
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      setChatResponse(data.answer || "I couldn't generate an answer. Please try again.");
    } catch (error) {
      setChatResponse('Error getting response. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getTrendIcon = (trend) => {
    if (trend === 'increasing') return <TrendingUp color="#10b981" size={20} />;
    if (trend === 'decreasing') return <TrendingDown color="#ef4444" size={20} />;
    return <TrendingUp color="#f59e0b" size={20} />;
  };

  const exportReport = () => {
    const reportContent = `
GOOGLE ADS TREND ANALYSIS REPORT
================================
Analyzed: ${monthsAnalyzed} months
Generated: ${new Date().toLocaleString()}

OVERALL DIRECTION: ${(trends.direction || 'N/A').replace(/_/g, ' ').toUpperCase()}

MONTHLY PERFORMANCE:
${monthlySummaries?.map(m => `${m.month}: ${m.summary?.totalConversions || 0} conversions at $${m.summary?.avgCPA?.toFixed(2) || '0'} CPA`).join('\n') || 'No monthly data'}

COMBINED TOTALS (${monthsAnalyzed} months):
- Total Spend: $${combinedTotals.totalSpend.toFixed(2)}
- Total Conversions: ${combinedTotals.totalConversions}
- Average CPA: $${combinedTotals.avgCPA.toFixed(2)}
- Average CTR: ${combinedTotals.avgCTR.toFixed(2)}%

KEY TRENDS:
- CPA: ${safeTrends.cpa?.trend || 'N/A'}
- Conversions: ${safeTrends.conversions?.trend || 'N/A'}
- CTR: ${safeTrends.ctr?.trend || 'N/A'}

AI ANALYSIS:
${llmTrendAnalysis || currentMonthAnalysis?.llmExecutiveSummary || 'No AI analysis available'}

---
Generated by Google Ads AI Agent (Powered by Gemini)
    `;
    
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ads_report_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxConv = monthlySummaries?.length > 0 ? Math.max(...monthlySummaries.map(m => m.summary?.totalConversions || 0), 1) : 1;

  return (
    <div className="trend-dashboard">
      <div className="dashboard-header">
        <div>
          <h2>📈 {monthsAnalyzed > 1 ? 'Multi-Month Trend Analysis' : 'Campaign Analysis Report'}</h2>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <span className="section-badge badge-success">
              <Calendar size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} />
              {monthsAnalyzed > 1 ? `${monthsAnalyzed} months analyzed (Combined Data)` : 'Single month analysis'}
            </span>
            {monthsAnalyzed > 1 && trends?.direction && (
              <span className={`section-badge ${trends.direction?.includes('positive') ? 'badge-success' : 'badge-critical'}`}>
                {(trends.direction||'').replace(/_/g,' ').toUpperCase()}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={exportReport} className="btn">
            <Download size={16} /> Export
          </button>
          <button onClick={onReset} className="btn">📤 New Analysis</button>
        </div>
      </div>

      {monthlySummaries.length > 1 && (
        <div className="date-range-summary">
          <AlertCircle size={16} />
          <span>
            📅 Analysis Period: {monthlySummaries[0]?.month} → {monthlySummaries[monthlySummaries.length - 1]?.month}
            {' | '}
            💰 Total Ad Spend: ${combinedTotals.totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            {' | '}
            🎯 Total Conversions: {combinedTotals.totalConversions.toLocaleString()}
          </span>
        </div>
      )}

      {/* KEY METRICS CARDS - NOW SHOWING COMBINED TOTALS */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Total Spend (All Months)</div>
          <div className="stat-value">
            ${combinedTotals.totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="stat-detail">
            {monthsAnalyzed} months combined
            {monthOverMonthChange.spendChange !== 0 && (
              <span className={monthOverMonthChange.spendChange > 0 ? 'negative' : 'positive'}>
                {' '}({monthOverMonthChange.spendChange > 0 ? '+' : ''}{monthOverMonthChange.spendChange.toFixed(1)}% vs first month)
              </span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Conversions (All Months)</div>
          <div className="stat-value">
            {combinedTotals.totalConversions.toLocaleString()}
          </div>
          <div className="stat-detail">
            Across {monthsAnalyzed} months
            {monthOverMonthChange.conversionsChange !== 0 && (
              <span className={monthOverMonthChange.conversionsChange > 0 ? 'positive' : 'negative'}>
                {' '}({monthOverMonthChange.conversionsChange > 0 ? '+' : ''}{monthOverMonthChange.conversionsChange.toFixed(1)}% vs first month)
              </span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Average CPA (Combined)</div>
          <div className="stat-value">
            ${combinedTotals.avgCPA.toFixed(2)}
          </div>
          <div className="stat-detail">
            Total Spend / Total Conversions
            {monthOverMonthChange.cpaChange !== 0 && (
              <span className={monthOverMonthChange.cpaChange < 0 ? 'positive' : 'negative'}>
                {' '}({monthOverMonthChange.cpaChange < 0 ? '↓' : '↑'} {Math.abs(monthOverMonthChange.cpaChange).toFixed(1)}% vs first month)
              </span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Average CTR (Combined)</div>
          <div className="stat-value">
            {combinedTotals.avgCTR.toFixed(2)}%
          </div>
          <div className="stat-detail">
            Total Clicks / Total Impressions × 100
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Average CPC (Combined)</div>
          <div className="stat-value">
            ${combinedTotals.avgCPC.toFixed(2)}
          </div>
          <div className="stat-detail">
            Total Spend / Total Clicks
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Clicks (All Months)</div>
          <div className="stat-value">
            {combinedTotals.totalClicks.toLocaleString()}
          </div>
          <div className="stat-detail">Across {monthsAnalyzed} months</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Active Campaigns</div>
          <div className="stat-value">
            {combinedTotals.campaignCount}
          </div>
          <div className="stat-detail">Average per month</div>
        </div>
      </div>

      {/* Direction Banner - Only for multi-month */}
      {monthsAnalyzed > 1 && trends?.direction && (
        <div className={`direction-banner ${trends.direction}`}>
          <Target size={24} />
          <div>
            <strong>Overall Performance Direction:</strong> {(trends.direction||'').replace(/_/g, ' ').toUpperCase()}
          </div>
        </div>
      )}

      {/* Trend Indicators - Only for multi-month */}
      {monthsAnalyzed > 1 && safeTrends.cpa && (
        <div className="trend-indicators">
          <div className="trend-item">
            <span className="trend-label">CPA Trend:</span>
            {getTrendIcon(safeTrends.cpa.trend)}
            <span className={`trend-val ${safeTrends.cpa.trend}`}>
              {safeTrends.cpa.trend === 'increasing' ? '↑ Increasing' : 
               safeTrends.cpa.trend === 'decreasing' ? '↓ Decreasing' : '→ Stable'}
            </span>
            {safeTrends.cpa.monthOverMonth?.length > 0 && (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                ({safeTrends.cpa.monthOverMonth[safeTrends.cpa.monthOverMonth.length-1]?.percentChange?.toFixed(1)}% last month)
              </span>
            )}
          </div>
          <div className="trend-item">
            <span className="trend-label">Conversions Trend:</span>
            {getTrendIcon(safeTrends.conversions.trend)}
            <span className={`trend-val ${safeTrends.conversions.trend}`}>
              {safeTrends.conversions.trend === 'increasing' ? '↑ Increasing' : 
               safeTrends.conversions.trend === 'decreasing' ? '↓ Decreasing' : '→ Stable'}
            </span>
          </div>
          <div className="trend-item">
            <span className="trend-label">CTR Trend:</span>
            {getTrendIcon(safeTrends.ctr.trend)}
            <span className={`trend-val ${safeTrends.ctr.trend}`}>
              {safeTrends.ctr.trend === 'increasing' ? '↑ Increasing' : 
               safeTrends.ctr.trend === 'decreasing' ? '↓ Decreasing' : '→ Stable'}
            </span>
          </div>
        </div>
      )}

      {/* Monthly Performance Chart - Only for multi-month with data */}
      {monthsAnalyzed > 1 && monthlySummaries && monthlySummaries.length > 1 && (
        <div className="section-card">
          <div className="section-title"><span className="icon">📊</span> Monthly Conversions</div>
          <div className="trend-bars">
            {monthlySummaries.map((month, idx) => {
              const heightPercent = maxConv > 0 ? ((month.summary?.totalConversions || 0) / maxConv) * 100 : 0;
              return (
                <div key={idx} className="trend-bar-col">
                  <div className="trend-bar-value">{month.summary?.totalConversions || 0}</div>
                  <div className="trend-bar-wrapper">
                    <div className="trend-bar" style={{ 
                      height: `${heightPercent}%`,
                      background: safeTrends.conversions?.trend === 'increasing' ? 'linear-gradient(180deg,#10b981,#059669)' : 'linear-gradient(180deg,#3b82f6,#2563eb)'
                    }} />
                  </div>
                  <div className="trend-bar-label">{month.month?.substring(0, 7) || 'N/A'}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          <BarChart3 size={18} /> Overview
        </button>
        <button className={`tab ${activeTab === 'insights' ? 'active' : ''}`} onClick={() => setActiveTab('insights')}>
          <Target size={18} /> AI Insights
        </button>
        {monthsAnalyzed > 1 && (
          <>
            <button className={`tab ${activeTab === 'trends' ? 'active' : ''}`} onClick={() => setActiveTab('trends')}>
              <TrendingUp size={18} /> Trends
            </button>
            <button className={`tab ${activeTab === 'seasonal' ? 'active' : ''}`} onClick={() => setActiveTab('seasonal')}>
              <Calendar size={18} /> Seasonal
            </button>
          </>
        )}
        <button className={`tab ${activeTab === 'recommendations' ? 'active' : ''}`} onClick={() => setActiveTab('recommendations')}>
          <Zap size={18} /> Recommendations
        </button>
        <button className={`tab ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
          <MessageCircle size={18} /> Ask AI
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <>
            <div className="section-card">
              <div className="section-title"><span className="icon">🤖</span> AI Executive Summary</div>
              <div className="executive-summary" style={{ whiteSpace: 'pre-wrap' }}>
                {llmTrendAnalysis || currentMonthAnalysis?.llmExecutiveSummary || currentMonthAnalysis?.llmInsights?.rawResponse || "Analysis complete. Check other tabs for details."}
              </div>
            </div>

            {currentMonthAnalysis?.performanceInsights?.topPerformers?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">🏆</span> Top Performing Campaigns (Recent)</div>
                {currentMonthAnalysis.performanceInsights.topPerformers.slice(0, 3).map((p, idx) => (
                  <div key={idx} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}>
                    <strong style={{ color: 'var(--success)' }}>{p.name}</strong> - {p.reason}
                    <div style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Score: {p.score}/100 | CPA: ${p.metrics?.cpa?.toFixed(2)} | Conversions: {p.metrics?.conversions}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {currentMonthAnalysis?.performanceInsights?.underperformers?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">⚠️</span> Campaigns Needing Attention (Recent)</div>
                {currentMonthAnalysis.performanceInsights.underperformers.slice(0, 3).map((p, idx) => (
                  <div key={idx} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}>
                    <strong style={{ color: 'var(--error)' }}>{p.name}</strong> - {p.reason}
                    <div style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Wasted Spend: ${p.metrics?.wastedSpend?.toFixed(2)} | CPA: ${p.metrics?.cpa?.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'insights' && (
          <>
            <div className="section-card">
              <div className="section-title"><span className="icon">🧠</span> Gemini AI Deep Analysis</div>
              <div className="executive-summary" style={{ whiteSpace: 'pre-wrap' }}>
                {currentMonthAnalysis?.llmInsights?.rawResponse || currentMonthAnalysis?.llmInsights || "AI insights will appear here after analysis."}
              </div>
            </div>
            
            {currentMonthAnalysis?.actionPlan && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">📋</span> 30-Day Action Plan</div>
                <div className="executive-summary" style={{ whiteSpace: 'pre-wrap' }}>
                  {currentMonthAnalysis.actionPlan}
                </div>
              </div>
            )}

            {currentMonthAnalysis?.recommendations?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">💡</span> Key Recommendations</div>
                {currentMonthAnalysis.recommendations.map((rec, idx) => (
                  <div key={idx} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{rec.title}</strong>
                    <p style={{ fontSize: '.85rem', color: 'var(--text-secondary)', margin: '4px 0' }}>{rec.description}</p>
                    {rec.expectedImpact && <span style={{ fontSize: '.82rem', color: 'var(--success)' }}>Expected: {rec.expectedImpact}</span>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'trends' && monthsAnalyzed > 1 && (
          <div className="section-card">
            <div className="section-title"><span className="icon">📈</span> Month-over-Month Changes</div>
            {safeTrends.cpa?.monthOverMonth?.length > 0 ? (
              <div className="campaign-table-wrap">
                <table className="campaign-table">
                  <thead>
                    <tr><th>Period</th><th>CPA Change</th><th>Conversions Change</th><th>Spend Change</th></tr>
                  </thead>
                  <tbody>
                    {safeTrends.cpa.monthOverMonth.map((change, idx) => (
                      <tr key={idx}>
                        <td>{monthlySummaries[idx]?.month} → {monthlySummaries[idx+1]?.month}</td>
                        <td style={{ color: change.percentChange > 0 ? 'var(--error)' : 'var(--success)' }}>
                          {change.percentChange > 0 ? '↑' : '↓'} {Math.abs(change.percentChange).toFixed(1)}%
                        </td>
                        <td style={{ color: (safeTrends.conversions?.monthOverMonth?.[idx]?.percentChange || 0) > 0 ? 'var(--success)' : 'var(--error)' }}>
                          {(safeTrends.conversions?.monthOverMonth?.[idx]?.percentChange || 0) > 0 ? '↑' : '↓'} {Math.abs(safeTrends.conversions?.monthOverMonth?.[idx]?.percentChange || 0).toFixed(1)}%
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {(safeTrends.spend?.monthOverMonth?.[idx]?.percentChange || 0) > 0 ? '↑' : '↓'} {Math.abs(safeTrends.spend?.monthOverMonth?.[idx]?.percentChange || 0).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Not enough data for trend analysis.</p>
            )}

            {safeTrends.cpa?.forecast && (
              <div style={{ marginTop: 20, padding: 18, background: 'var(--bg-input)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <h4 style={{ color: 'var(--accent)', marginBottom: 8 }}>📊 Next Month Forecast</h4>
                <p style={{ fontSize: '.9rem', color: 'var(--text-secondary)' }}>
                  Predicted CPA: <strong style={{ color: 'var(--text-primary)' }}>${safeTrends.cpa.forecast.predictedValue?.toFixed(2)}</strong>
                </p>
                <p style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Confidence: {safeTrends.cpa.forecast.confidence} ({safeTrends.cpa.forecast.method})
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'seasonal' && monthsAnalyzed > 1 && (
          <>
            {seasonalPatterns ? (
              <div className="insights-grid">
                <div className="insight-card low">
                  <div className="insight-header"><span className="insight-title">🏆 Best Month</span></div>
                  <div className="insight-desc" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{seasonalPatterns.bestMonthForConversions?.month}</div>
                  <p style={{ fontSize: '.85rem', color: 'var(--success)', marginTop: 8 }}>
                    {seasonalPatterns.bestMonthForConversions?.conversions} conversions at ${seasonalPatterns.bestMonthForConversions?.spend?.toFixed(2)}
                  </p>
                </div>
                <div className="insight-card critical">
                  <div className="insight-header"><span className="insight-title">📉 Worst Month</span></div>
                  <div className="insight-desc" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{seasonalPatterns.worstMonthForConversions?.month}</div>
                  <p style={{ fontSize: '.85rem', color: 'var(--error)', marginTop: 8 }}>
                    {seasonalPatterns.worstMonthForConversions?.conversions} conversions at ${seasonalPatterns.worstMonthForConversions?.spend?.toFixed(2)}
                  </p>
                </div>
                <div className="insight-card medium">
                  <div className="insight-header"><span className="insight-title">💰 Most Efficient</span></div>
                  <div className="insight-desc" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{seasonalPatterns.bestMonthForEfficiency?.month}</div>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Need 4+ months for seasonality.</p>
            )}
            
            {seasonalPatterns?.pattern && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <strong>Pattern:</strong> {seasonalPatterns.pattern}<br/>
                {seasonalPatterns.recommendation && (
                  <span style={{ color: 'var(--accent)', marginTop: 8, display: 'inline-block' }}>💡 {seasonalPatterns.recommendation}</span>
                )}
              </div>
            )}

            {campaignComparison?.improving?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">📈</span> Campaigns Improving Over Time</div>
                {campaignComparison.improving.slice(0, 5).map((camp, idx) => (
                  <div key={idx} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}>
                    <strong style={{ color: 'var(--success)' }}>✅ {camp.name}</strong>: CPA improved {camp.improvement}% 
                    <span style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                      (${camp.firstCPA?.toFixed(2)} → ${camp.lastCPA?.toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            )}

            {campaignComparison?.worsening?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">📉</span> Campaigns Getting Worse</div>
                {campaignComparison.worsening.slice(0, 5).map((camp, idx) => (
                  <div key={idx} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}>
                    <strong style={{ color: 'var(--error)' }}>⚠️ {camp.name}</strong>: CPA increased {camp.decline}%
                    <span style={{ fontSize: '.82rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                      (${camp.firstCPA?.toFixed(2)} → ${camp.lastCPA?.toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'recommendations' && (
          <>
            {trends?.recommendations?.length > 0 && (
              <div className="insights-grid">
                {trends.recommendations.map((rec, idx) => (
                  <div key={idx} className={`insight-card ${rec.priority}`}>
                    <div className="insight-header">
                      <span className="insight-title">{rec.title}</span>
                      <span className={`section-badge badge-${rec.priority}`}>{rec.priority}</span>
                    </div>
                    <p className="insight-desc">{rec.description}</p>
                    <ul style={{ paddingLeft: 18, margin: '10px 0 0', fontSize: '.85rem', color: 'var(--text-secondary)' }}>
                      {rec.actions?.map((action, actionIdx) => (
                        <li key={actionIdx} style={{ marginBottom: 4 }}>{action}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {currentMonthAnalysis?.recommendations?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">🎯</span> Campaign-Specific Recommendations</div>
                {currentMonthAnalysis.recommendations.map((rec, idx) => (
                  <div key={idx} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{rec.title}</strong>
                    <p style={{ fontSize: '.85rem', color: 'var(--text-secondary)', margin: '4px 0' }}>{rec.description}</p>
                    {rec.expectedImpact && <p style={{ fontSize: '.82rem', color: 'var(--success)', margin: '4px 0' }}>📊 Expected Impact: {rec.expectedImpact}</p>}
                    {rec.action && <p style={{ fontSize: '.82rem', color: 'var(--accent)', margin: '0' }}>🔧 Action: {rec.action}</p>}
                  </div>
                ))}
              </div>
            )}

            {currentMonthAnalysis?.performanceInsights?.keyRecommendations?.length > 0 && (
              <div className="section-card" style={{ marginTop: 18 }}>
                <div className="section-title"><span className="icon">⚡</span> Quick Wins</div>
                <ul style={{ paddingLeft: 18, margin: 0, fontSize: '.9rem' }}>
                  {currentMonthAnalysis.performanceInsights.keyRecommendations.map((rec, idx) => (
                    <li key={idx} style={{ marginBottom: 6 }}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {(!trends?.recommendations?.length && !currentMonthAnalysis?.recommendations?.length && !currentMonthAnalysis?.performanceInsights?.keyRecommendations?.length) && (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 30 }}>No specific recommendations yet. Upload more data for detailed suggestions.</p>
            )}
          </>
        )}

        {activeTab === 'chat' && (
          <div className="chat-section">
            <div className="chat-header">
              <div className="chat-header-dot" />
              <h3>AI Campaign Analyst</h3>
            </div>
            <div className="chat-messages">
              <div className="chat-message assistant">
                <div>Ask about your campaign data — trends, forecasts, or optimization ideas.</div>
              </div>
              {chatResponse && (
                <div className="chat-message assistant">
                  <div style={{ whiteSpace: 'pre-wrap' }}>{chatResponse}</div>
                </div>
              )}
            </div>
            {!chatResponse && (
              <div className="chat-suggestions">
                {['Best campaign?', 'Wasted spend?', 'Improve CVR?', 'Next month plan?'].map((q, idx) => (
                  <button key={idx} className="chat-suggestion" onClick={() => setChatQuestion(q)}>{q}</button>
                ))}
              </div>
            )}
            <div className="chat-input-area">
              <input 
                className="chat-input" 
                value={chatQuestion} 
                onChange={e => setChatQuestion(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && handleAskQuestion()} 
                placeholder="Ask about your data..." 
                disabled={isLoading} 
              />
              <button 
                className="chat-send" 
                onClick={handleAskQuestion} 
                disabled={isLoading || !chatQuestion.trim()}
              >
                {isLoading ? '...' : 'Send'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrendDashboard;
