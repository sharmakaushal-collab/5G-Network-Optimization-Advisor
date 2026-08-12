// src/components/RecommendationPanel.jsx
import React, { useState } from 'react';
import { PriorityBadge } from './KPICard';

const CATEGORY_ICONS = {
  Congestion:           '📡',
  Bandwidth:            '📶',
  Latency:              '⚡',
  Reliability:          '🔒',
  'Signal Quality':     '📻',
  Energy:               '🔋',
  Mobility:             '🔄',
  'Spectral Efficiency':'📊',
  Proactive:            '🔮',
  Status:               '✅',
};

export default function RecommendationPanel({ recommendations }) {
  const [expanded, setExpanded] = useState(null);

  if (!recommendations || recommendations.length === 0) {
    return <div style={{ color: '#64748b', padding: 24, textAlign: 'center' }}>No recommendations available.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {recommendations.map((rec, i) => (
        <div key={i}
          style={{
            background: '#111827',
            border: `1px solid ${
              rec.priority === 'Critical' ? '#ef444430' :
              rec.priority === 'Warning'  ? '#f59e0b30' : '#1e293b'
            }`,
            borderRadius: 10,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14,
              cursor: 'pointer',
              userSelect: 'none',
            }}
            onClick={() => setExpanded(expanded === i ? null : i)}
          >
            <span style={{ fontSize: 22 }}>{CATEGORY_ICONS[rec.category] || '📌'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                <PriorityBadge priority={rec.priority} />
                <span style={{
                  fontSize: 11, padding: '2px 8px', borderRadius: 12,
                  background: '#1e293b', color: '#94a3b8',
                }}>
                  {rec.category}
                </span>
                {rec.cell_id && (
                  <span style={{ fontSize: 11, color: '#60a5fa', fontWeight: 600 }}>{rec.cell_id}</span>
                )}
                {rec.band && (
                  <span style={{ fontSize: 11, color: '#64748b' }}>({rec.band})</span>
                )}
              </div>
              <div style={{ fontSize: 14, color: '#e2e8f0', fontWeight: 500 }}>{rec.issue}</div>
            </div>
            <span style={{ color: '#475569', fontSize: 18, marginTop: 2 }}>
              {expanded === i ? '▲' : '▼'}
            </span>
          </div>

          {expanded === i && (
            <div style={{
              padding: '0 18px 18px',
              borderTop: '1px solid #1e293b',
              paddingTop: 14,
            }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                  Recommendation
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.7, background: '#0d1117', padding: '12px 16px', borderRadius: 8, borderLeft: '3px solid #3b82f6' }}>
                  {rec.recommendation}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.8 }}>Impact</div>
                  <span style={{
                    padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                    background: rec.impact === 'High' ? '#2a0a0a' : rec.impact === 'Medium' ? '#2a1f0a' : '#0f1a2a',
                    color:      rec.impact === 'High' ? '#f87171' : rec.impact === 'Medium' ? '#fbbf24' : '#60a5fa',
                    border:     `1px solid ${rec.impact === 'High' ? '#ef444440' : rec.impact === 'Medium' ? '#f59e0b40' : '#3b82f640'}`,
                  }}>
                    {rec.impact}
                  </span>
                </div>
                {rec.estimated_gain && (
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.8 }}>Estimated Gain</div>
                    <span style={{ fontSize: 12, color: '#4ade80', fontWeight: 500 }}>↑ {rec.estimated_gain}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
