// src/components/CellTable.jsx
import React from 'react';
import { HealthBar, PriorityBadge } from './KPICard';

const STATUS_DOT = { Healthy: '#22c55e', Degraded: '#f59e0b', Critical: '#ef4444' };

export default function CellTable({ cells, onSelect }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1e293b' }}>
            {['Cell ID','Band','Status','Health','BW %','Latency','UEs','Action'].map(h => (
              <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cells.map((c, i) => (
            <tr key={c.cell_id}
              style={{
                borderBottom: '1px solid #111827',
                background: i % 2 === 0 ? '#0d1117' : '#111827',
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#1a2035'}
              onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? '#0d1117' : '#111827'}
            >
              <td style={{ padding: '10px 14px', fontWeight: 600, color: '#60a5fa' }}>{c.cell_id}</td>
              <td style={{ padding: '10px 14px' }}>
                <span style={{ padding: '2px 8px', background: '#1e293b', borderRadius: 6, fontSize: 11, color: '#94a3b8' }}>{c.band}</span>
              </td>
              <td style={{ padding: '10px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: STATUS_DOT[c.status] || '#64748b', display: 'inline-block' }} />
                  <span style={{ color: STATUS_DOT[c.status] || '#94a3b8', fontWeight: 500 }}>{c.status}</span>
                </div>
              </td>
              <td style={{ padding: '10px 14px', minWidth: 120 }}>
                <HealthBar score={c.overall_health} />
              </td>
              <td style={{ padding: '10px 14px' }}>
                <span style={{ color: c.bandwidth_utilization >= 90 ? '#ef4444' : c.bandwidth_utilization >= 70 ? '#f59e0b' : '#4ade80' }}>
                  {c.bandwidth_utilization}%
                </span>
              </td>
              <td style={{ padding: '10px 14px' }}>
                <span style={{ color: c.latency_ms >= 40 ? '#ef4444' : c.latency_ms >= 20 ? '#f59e0b' : '#4ade80' }}>
                  {c.latency_ms} ms
                </span>
              </td>
              <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{c.connected_ues}</td>
              <td style={{ padding: '10px 14px' }}>
                <button
                  onClick={() => onSelect && onSelect(c.cell_id)}
                  style={{
                    padding: '4px 12px', borderRadius: 6, border: '1px solid #334155',
                    background: 'transparent', color: '#60a5fa', fontSize: 12,
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.target.style.background = '#1e3a5f'; e.target.style.borderColor = '#60a5fa'; }}
                  onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.borderColor = '#334155'; }}
                >
                  Details →
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
