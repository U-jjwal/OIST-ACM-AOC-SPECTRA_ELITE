import React from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler, ArcElement
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler, ArcElement);

const defaultOpts = { 
  responsive: true, 
  maintainAspectRatio: false, 
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: { 
    legend: { 
      position: 'top',
      align: 'end',
      labels: { 
        color: '#8F9098', 
        font: { family: 'Inter', size: 12 },
        usePointStyle: true,
        boxWidth: 8
      } 
    } 
  }, 
  scales: { 
    x: { 
      ticks: { color: '#8F9098', font: { family: 'Inter', size: 11 } }, 
      grid: { display: false, color: 'rgba(255,255,255,0.05)' } 
    }, 
    y: { 
      beginAtZero: true,
      ticks: { color: '#8F9098', font: { family: 'Inter', size: 11 } }, 
      grid: { color: 'rgba(255,255,255,0.05)' } 
    } 
  } 
};

const MetricsChart = ({ data, fullData }) => {
  if (!data || data.length === 0) return null;

  const labels = data.map(d => d.label);

  const spendCpaData = {
    labels,
    datasets: [
      { 
        type: 'line',
        label: 'Spend ($)', 
        data: data.map(d => d.summary.totalSpend), 
        borderColor: '#6D5EF9', 
        backgroundColor: 'rgba(109, 94, 249, 0.1)',
        borderWidth: 2,
        fill: true, 
        tension: 0.4,
        yAxisID: 'y'
      },
      { 
        type: 'line',
        label: 'Avg CPA ($)', 
        data: data.map(d => d.summary.avgCPA), 
        borderColor: '#F59E0B', 
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.4,
        yAxisID: 'y1'
      }
    ]
  };

  const spendCpaOpts = {
    ...defaultOpts,
    scales: {
      ...defaultOpts.scales,
      y: {
        ...defaultOpts.scales.y,
        type: 'linear',
        display: true,
        position: 'left',
      },
      y1: {
        ...defaultOpts.scales.y,
        type: 'linear',
        display: true,
        position: 'right',
        grid: { drawOnChartArea: false },
      }
    }
  };

  const convData = {
    labels,
    datasets: [
      { 
        label: 'Conversions', 
        data: data.map(d => d.summary.totalConversions), 
        backgroundColor: '#10B981', 
        borderRadius: 4,
        barPercentage: 0.6
      }
    ]
  };

  const ctrData = {
    labels,
    datasets: [
      {
        type: 'line',
        label: 'Avg CTR (%)',
        data: data.map(d => d.summary.avgCTR),
        borderColor: '#3B82F6',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.4,
      }
    ]
  };

  // Top 5 campaigns by spend
  let doughnutData = null;
  if (fullData && fullData.length > 0) {
    const campaignSpends = {};
    fullData.forEach(c => {
      campaignSpends[c.campaign] = (campaignSpends[c.campaign] || 0) + (c.cost || 0);
    });
    
    const sortedSpends = Object.entries(campaignSpends).sort((a, b) => b[1] - a[1]);
    const top5 = sortedSpends.slice(0, 5);
    const others = sortedSpends.slice(5).reduce((sum, [, spend]) => sum + spend, 0);
    
    if (others > 0) top5.push(['Others', others]);
    
    doughnutData = {
      labels: top5.map(d => d[0].length > 20 ? d[0].substring(0, 20) + '...' : d[0]),
      datasets: [{
        data: top5.map(d => d[1]),
        backgroundColor: ['#6D5EF9', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#6B7280'],
        borderWidth: 0,
        hoverOffset: 4
      }]
    };
  }

  return (
    <div className="metrics-grid">
      <div className="chart-wrapper">
        <h4 className="chart-title">Spend vs CPA Over Time</h4>
        <div style={{ height: '240px' }}>
          <Line data={spendCpaData} options={spendCpaOpts} />
        </div>
      </div>

      <div className="chart-wrapper">
        <h4 className="chart-title">Conversions per Month</h4>
        <div style={{ height: '200px' }}>
          <Bar data={convData} options={defaultOpts} />
        </div>
      </div>

      <div className="chart-wrapper">
        <h4 className="chart-title">CTR Trend</h4>
        <div style={{ height: '200px' }}>
          <Line data={ctrData} options={defaultOpts} />
        </div>
      </div>

      {doughnutData && (
        <div className="chart-wrapper">
          <h4 className="chart-title">Spend Distribution</h4>
          <div style={{ height: '200px', display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={doughnutData} options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { position: 'right', labels: { color: '#8F9098', font: { family: 'Inter', size: 11 }, usePointStyle: true, boxWidth: 6 } }
              },
              cutout: '70%'
            }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default MetricsChart;
