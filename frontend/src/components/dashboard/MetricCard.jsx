import React from 'react';

export default function MetricCard({ label, value, subtitle, icon: Icon, tone = 'info' }) {
  const formattedValue =
    typeof value === 'number' && value >= 0 && value < 10 ? `0${value}` : String(value ?? '00');
  const iconClass = tone === 'danger' ? 'danger' : tone === 'success' ? 'success' : tone === 'warning' ? 'warning' : '';

  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        {Icon && (
          <span className={`metric-icon ${iconClass}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="metric-value">{formattedValue}</div>
      <div className="metric-sub">{subtitle}</div>
    </div>
  );
}
