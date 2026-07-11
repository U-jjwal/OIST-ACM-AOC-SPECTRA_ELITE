import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import InsightsCard from './InsightsCard.jsx';
import MetricsChart from './MetricsChart.jsx';
import ChatInterface from './ChatInterface.jsx';

const fmt = (v) => v != null ? (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : v) : '—';
const fmtCur = (v) => v != null ? `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';

const ReportDashboard = ({ data, sessionId, onNewAnalysis }) => {
  const [tab, setTab] = useState('overview');
  const { statistics: stats, performanceInsights: perf, recommendations, llmInsights, llmExecutiveSummary, actionPlan } = data || {};

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'insights', label: '💡 AI Insights' },
    { id: 'campaigns', label: '📋 Campaigns' },
    { id: 'recommendations', label: '🎯 Recommendations' },
    { id: 'chat', label: '💬 Chat' }
  ];

  const getScoreColor = (s) => s >= 70 ? '#10b981' : s >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Campaign Analysis Report</h2>
        <div className="dashboard-actions">
          <button className="btn" onClick={onNewAnalysis}>📤 New Analysis</button>
        </div>
      </div>

      <div className="tabs">
        {tabs.map(t => <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <>
          <div className="stats-row">
            <div className="stat-card"><div className="stat-label">Total Spend</div><div className="stat-value">{fmtCur(stats?.totalCost)}</div></div>
            <div className="stat-card"><div className="stat-label">Conversions</div><div className="stat-value">{fmt(stats?.totalConversions)}</div></div>
            <div className="stat-card"><div className="stat-label">Avg CPA</div><div className="stat-value">{fmtCur(stats?.avgCPA)}</div></div>
            <div className="stat-card"><div className="stat-label">Avg CTR</div><div className="stat-value">{fmt(stats?.avgCTR)}%</div></div>
            <div className="stat-card"><div className="stat-label">Avg CPC</div><div className="stat-value">{fmtCur(stats?.avgCPC)}</div></div>
            <div className="stat-card"><div className="stat-label">Total Clicks</div><div className="stat-value">{fmt(stats?.totalClicks)}</div></div>
            <div className="stat-card"><div className="stat-label">Impressions</div><div className="stat-value">{fmt(stats?.totalImpressions)}</div></div>
          </div>

          {llmExecutiveSummary && (
            <div className="section-card" style={{ marginTop: 18 }}>
              <div className="section-title"><span className="icon">📝</span> Executive Summary <span className="section-badge badge-success">AI</span></div>
              <div className="executive-summary markdown-content"><ReactMarkdown>{llmExecutiveSummary}</ReactMarkdown></div>
            </div>
          )}

          <MetricsChart campaigns={perf?.campaigns || []} campaignTypes={stats?.campaignTypes || {}} />
        </>
      )}

      {/* AI INSIGHTS TAB */}
      {tab === 'insights' && (
        <>
          {llmInsights?.rawResponse && (
            <div className="section-card">
              <div className="section-title"><span className="icon">🤖</span> AI-Powered Analysis <span className="section-badge badge-success">Gemini</span></div>
              <div className="markdown-content"><ReactMarkdown>{llmInsights.rawResponse}</ReactMarkdown></div>
            </div>
          )}
          {actionPlan && (
            <div className="section-card" style={{ marginTop: 18 }}>
              <div className="section-title"><span className="icon">📋</span> 30-Day Action Plan</div>
              <div className="action-plan markdown-content"><ReactMarkdown>{actionPlan}</ReactMarkdown></div>
            </div>
          )}
          {perf?.topPerformers?.length > 0 && (
            <div className="section-card" style={{ marginTop: 18 }}>
              <div className="section-title"><span className="icon">🏆</span> Top Performers</div>
              {perf.topPerformers.map((c, i) => <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}><strong>{c.name}</strong> — <span style={{ color: 'var(--success)' }}>{c.reason}</span></div>)}
            </div>
          )}
          {perf?.underperformers?.length > 0 && (
            <div className="section-card" style={{ marginTop: 18 }}>
              <div className="section-title"><span className="icon">⚠️</span> Underperformers</div>
              {perf.underperformers.map((c, i) => <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '.9rem' }}><strong>{c.name}</strong> — <span style={{ color: 'var(--error)' }}>{c.reason}</span> <span style={{ color: 'var(--text-muted)', fontSize: '.8rem' }}>(wasted: {fmtCur(c.wastedSpend)})</span></div>)}
            </div>
          )}
        </>
      )}

      {/* CAMPAIGNS TAB */}
      {tab === 'campaigns' && perf?.campaigns && (
        <div className="section-card">
          <div className="section-title"><span className="icon">📋</span> Campaign Performance ({perf.campaigns.length})</div>
          <div className="campaign-table-wrap">
            <table className="campaign-table">
              <thead><tr><th>Campaign</th><th>Type</th><th>Score</th><th>Clicks</th><th>Impr.</th><th>CTR</th><th>CPC</th><th>Cost</th><th>Conv.</th><th>CPA</th><th>Conv Rate</th></tr></thead>
              <tbody>
                {perf.campaigns.map((c, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</td>
                    <td>{c.type || '—'}</td>
                    <td><div className="score-bar"><div className="score-bar-fill" style={{ width: `${c.performanceScore}%`, background: getScoreColor(c.performanceScore) }} /></div>{c.performanceScore}</td>
                    <td>{fmt(c.clicks)}</td><td>{fmt(c.impressions)}</td><td>{fmt(c.ctr)}%</td><td>{fmtCur(c.avgCpc)}</td><td>{fmtCur(c.cost)}</td><td>{fmt(c.conversions)}</td><td>{fmtCur(c.costPerConv)}</td><td>{fmt(c.convRate)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RECOMMENDATIONS TAB */}
      {tab === 'recommendations' && recommendations && (
        <>
          <div className="section-card">
            <div className="section-title"><span className="icon">🎯</span> Actionable Recommendations ({recommendations.length})</div>
          </div>
          <div className="insights-grid" style={{ marginTop: 18 }}>
            {recommendations.map((r, i) => <InsightsCard key={i} recommendation={r} />)}
          </div>
        </>
      )}

      {/* CHAT TAB */}
      {tab === 'chat' && <ChatInterface sessionId={sessionId} />}
    </div>
  );
};

export default ReportDashboard;
