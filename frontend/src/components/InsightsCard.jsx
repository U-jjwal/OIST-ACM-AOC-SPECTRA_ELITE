import React from 'react';

const InsightsCard = ({ recommendation }) => {
  const { type, priority, title, description, action, expectedImpact } = recommendation;

  const typeIcons = {
    budget_reallocation: '💰', creative_optimization: '🎨', cost_optimization: '📉',
    conversion_optimization: '🎯', campaign_management: '⚙️', attribution_optimization: '📊'
  };

  return (
    <div className={`insight-card ${priority}`} id={`insight-${type}`}>
      <div className="insight-header">
        <span className="insight-title">{typeIcons[type] || '💡'} {title}</span>
        <span className={`section-badge badge-${priority}`}>{priority}</span>
      </div>
      <p className="insight-desc">{description}</p>
      {action && <div className="insight-action">💡 {action}</div>}
      {expectedImpact && <p className="insight-impact">📈 {expectedImpact}</p>}
    </div>
  );
};

export default InsightsCard;
