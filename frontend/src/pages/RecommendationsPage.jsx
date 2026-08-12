// src/pages/RecommendationsPage.jsx
import React, { useEffect, useState } from 'react';
import { fetchRecs } from '../utils/api';
import RecommendationPanel from '../components/RecommendationPanel';

const CATEGORIES = ['All', 'Congestion', 'Bandwidth', 'Latency', 'Reliability', 'Signal Quality', 'Energy', 'Mobility', 'Spectral Efficiency', 'Proactive'];
const PRIORITIES = ['All', 'Critical', 'Warning', 'Info'];

export default function RecommendationsPage() {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState('All');
  const [priFilter, setPriFilter] = useState('All');

  useEffect(() => {
    fetchRecs().then(r => { setRecs(r.data.recommendations); setLoading(false); }).catch(console.error);
  }, []);

  const filtered = recs.filter(r =>
    (catFilter === 'All' || r.category === catFilter) &&
    (priFilter === 'All' || r.priority === priFilter)
  );

  const counts = { Critical: 0, Warning: 0, Info: 0 };
  recs.forEach(r => { if (counts[r.priority] !== undefined) counts[r.priority]++; });

  const FilterBtn = ({ label, active, onClick }) => (
    <button onClick={onClick} style={{
      padding: '5px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
      border: active ? '1px solid #3b82f6' : '1px solid #1e293b',
      background: active ? '#1e3a5f' : 'transparent',
      color: active ? '#60a5fa' : '#64748b',
      transition: 'all 0.15s',
    }}>{label}</button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>
          Optimization Recommendations
        </h2>
        <p style={{ color: '#64748b', fontSize: 13 }}>
          AI-generated, prioritised actions across all 5G cells
        </p>
      </div>

      {/* Summary */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {[
          { label: 'Critical', count: counts.Critical, color: '#ef4444' },
          { label: 'Warning',  count: counts.Warning,  color: '#f59e0b' },
          { label: 'Info',     count: counts.Info,     color: '#60a5fa' },
          { label: 'Total',    count: recs.length,     color: '#94a3b8' },
        ].map(({ label, count, color }) => (
          <div key={label} style={{
            padding: '12px 20px', background: '#111827', border: `1px solid ${color}30`,
            borderRadius: 10, display: 'flex', gap: 12, alignItems: 'center',
          }}>
            <span style={{ fontSize: 13, color: '#64748b' }}>{label}</span>
            <span style={{ fontSize: 24, fontWeight: 700, color }}>{count}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 10, padding: 16 }}>
        <div style={{ marginBottom: 10 }}>
          <span style={{ fontSize: 12, color: '#64748b', marginRight: 10, fontWeight: 600 }}>PRIORITY:</span>
          <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
            {PRIORITIES.map(p => <FilterBtn key={p} label={p} active={priFilter === p} onClick={() => setPriFilter(p)} />)}
          </div>
        </div>
        <div>
          <span style={{ fontSize: 12, color: '#64748b', marginRight: 10, fontWeight: 600 }}>CATEGORY:</span>
          <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
            {CATEGORIES.map(c => <FilterBtn key={c} label={c} active={catFilter === c} onClick={() => setCatFilter(c)} />)}
          </div>
        </div>
      </div>

      {/* Panel */}
      <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
        {loading
          ? <div style={{ color: '#64748b', textAlign: 'center', padding: 40 }}>Loading recommendations…</div>
          : <>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}>
                Showing {filtered.length} of {recs.length} recommendations
              </div>
              <RecommendationPanel recommendations={filtered} />
            </>
        }
      </div>
    </div>
  );
}
