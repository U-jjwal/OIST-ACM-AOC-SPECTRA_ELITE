import React, { useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

const Leaderboard = ({ fullData }) => {
  const [sortConfig, setSortConfig] = useState({ key: 'cost_per_conv', direction: 'asc' });

  if (!fullData || fullData.length === 0) return null;

  // Calculate averages to determine verdicts
  const avgCPA = fullData.reduce((s, c) => s + (c.cost_per_conv || 0), 0) / fullData.length;

  const sortedData = [...fullData].sort((a, b) => {
    let aValue = a[sortConfig.key] || 0;
    let bValue = b[sortConfig.key] || 0;
    
    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getVerdict = (cpa, conversions) => {
    if (conversions === 0 || cpa > avgCPA * 1.5) return { label: 'Underperformer', class: 'badge-danger' };
    if (cpa < avgCPA * 0.8 && conversions > 0) return { label: 'Top Performer', class: 'badge-success' };
    return { label: 'Average', class: 'badge-warning' };
  };

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  return (
    <div className="card leaderboard-card">
      <div className="card-header">
        <h3>Campaign Leaderboard</h3>
      </div>
      <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead style={{ position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 1 }}>
            <tr>
              <th onClick={() => requestSort('campaign')} style={{ cursor: 'pointer' }}>Campaign Name</th>
              <th onClick={() => requestSort('month')} style={{ cursor: 'pointer' }}>Month</th>
              <th onClick={() => requestSort('cost')} className="align-right" style={{ cursor: 'pointer' }}>Spend</th>
              <th onClick={() => requestSort('conversions')} className="align-right" style={{ cursor: 'pointer' }}>Conversions</th>
              <th onClick={() => requestSort('cost_per_conv')} className="align-right" style={{ cursor: 'pointer' }}>CPA</th>
              <th>Verdict</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map((c, i) => {
              const verdict = getVerdict(c.cost_per_conv, c.conversions);
              return (
                <tr key={i}>
                  <td className="font-medium">{c.campaign}</td>
                  <td>{c.month}</td>
                  <td className="align-right">{formatCurrency(c.cost)}</td>
                  <td className="align-right">{c.conversions}</td>
                  <td className="align-right">{formatCurrency(c.cost_per_conv)}</td>
                  <td>
                    <span className={`badge ${verdict.class}`}>{verdict.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Leaderboard;
