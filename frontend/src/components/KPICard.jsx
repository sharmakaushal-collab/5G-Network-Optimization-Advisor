// src/components/KPICard.jsx
import React from 'react';

const STATUS_COLOR = {
  Healthy:  { bg: '#0f2a1a', border: '#22c55e', text: '#4ade80' },
  Degraded: { bg: '#2a1f0a', border: '#f59e0b', text: '#fbbf24' },
  Critical: { bg: '#2a0a0a', border: '#ef4444', text: '#f87171' },
};

const PRIORITY_COLOR = {
  Critical: '#ef4444',
  Warning:  '#f59e0b',
  Info:     '#60a5fa',
  ok:       '#4ade80',
};

export function KPICard({ title, value, unit, subtitle, status, icon: Icon, color }) {
  const col = color || '#60a5fa';
  return (
    <div style={{
      background: 'linear-gradient(135deg, #111827 0%, #1a2035 100%)',
      border: `1px solid #1e293b`,
      borderRadius: 12,
      padding: '20px 24px',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, width: 4, height: '100%', background: col, borderRadius: '12px 0 0 12px' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>
        {Icon && <Icon size={16} color={col} />}
        {title}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span style={{ fontSize: 28, fontWeight: 700, color: col }}>{value ?? '—'}</span>
        {unit && <span style={{ fontSize: 14, color: '#64748b' }}>{unit}</span>}
      </div>
      {subtitle && <div style={{ fontSize: 12, color: '#64748b' }}>{subtitle}</div>}
      {status && (
        <div style={{
          marginTop: 4,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          background: STATUS_COLOR[status]?.bg || '#1a1f2e',
          border: `1px solid ${STATUS_COLOR[status]?.border || '#334155'}`,
          color: STATUS_COLOR[status]?.text || '#94a3b8',
          padding: '2px 10px',
          borderRadius: 20,
          fontSize: 11,
          fontWeight: 600,
          width: 'fit-content',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
          {status}
        </div>
      )}
    </div>
  );
}

export function AlertBadge({ priority, count }) {
  const color = PRIORITY_COLOR[priority] || '#94a3b8';
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '8px 16px',
      background: `${color}14`,
      border: `1px solid ${color}40`,
      borderRadius: 8,
    }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
      <span style={{ fontSize: 13, color: '#94a3b8' }}>{priority}</span>
      <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 16, color }}>{count}</span>
    </div>
  );
}

export function HealthBar({ score }) {
  const color = score >= 80 ? '#22c55e' : score >= 55 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b', marginBottom: 4 }}>
        <span>Health Score</span><span style={{ color, fontWeight: 600 }}>{score}/100</span>
      </div>
      <div style={{ height: 6, background: '#1e293b', borderRadius: 3 }}>
        <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 3, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}

export function PriorityBadge({ priority }) {
  const color = PRIORITY_COLOR[priority] || '#94a3b8';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 10px', borderRadius: 20,
      background: `${color}18`, border: `1px solid ${color}50`,
      fontSize: 11, fontWeight: 600, color,
    }}>
      {priority}
    </span>
  );
}
