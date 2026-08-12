// src/pages/AnomaliesPage.jsx
import React, { useEffect, useState } from 'react';
import { fetchAnomalies } from '../utils/api';
import { AnomalyScoreChart } from '../components/Charts';

const FIELD_LABELS = {
  bandwidth_utilization: 'BW Util %',
  latency_ms: 'Latency ms',
  packet_loss_pct: 'Pkt Loss %',
  sinr_db: 'SINR dB',
  energy_kw: 'Energy kW',
  connected_ues: 'UEs',
  throughput_gbps: 'Throughput Gbps',
  spec_efficiency: 'Spec Eff.',
  handover_success_rate: 'HSR %',
};

export default function AnomaliesPage() {
  const [anomalies, setAnomalies] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hours, setHours] = useState(24);

  useEffect(() => {
    setLoading(true);
    fetchAnomalies(hours).then(r => {
      setAnomalies(r.data.anomalies);
      setTotal(r.data.total_anomalies);
      setLoading(false);
    }).catch(console.error);
  }, [hours]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>Anomaly Detection</h2>
          <p style={{ color: '#64748b', fontSize: 13 }}>
            AI (Isolation Forest) detected {total} anomalies in the last {hours} hours
          </p>
        </div>
        <select value={hours} onChange={e => setHours(Number(e.target.value))} style={{
          padding: '8px 14px', borderRadius: 8, border: '1px solid #334155',
          background: '#1e293b', color: '#94a3b8', fontSize: 13, cursor: 'pointer',
        }}>
          <option value={6}>Last 6 hours</option>
          <option value={12}>Last 12 hours</option>
          <option value={24}>Last 24 hours</option>
          <option value={48}>Last 48 hours</option>
        </select>
      </div>

      {!loading && anomalies.length > 0 && (
        <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0', marginBottom: 16 }}>Anomaly Score by Cell</h3>
          <AnomalyScoreChart anomalies={anomalies} />
        </div>
      )}

      <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0', marginBottom: 16 }}>
          Detected Anomalies (top 50)
        </h3>
        {loading ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: 40 }}>Running anomaly detection…</div>
        ) : anomalies.length === 0 ? (
          <div style={{ color: '#4ade80', textAlign: 'center', padding: 40 }}>
            ✅ No anomalies detected in the selected period
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e293b' }}>
                  {['#', 'Cell', 'Timestamp', 'Anomaly Score', 'BW%', 'Latency', 'Pkt Loss', 'SINR', 'Energy'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {anomalies.map((a, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #111827', background: i % 2 === 0 ? '#0d1117' : '#111827' }}>
                    <td style={{ padding: '8px 12px', color: '#475569' }}>{i + 1}</td>
                    <td style={{ padding: '8px 12px', color: '#f87171', fontWeight: 600 }}>{a.cell_id}</td>
                    <td style={{ padding: '8px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {a.timestamp?.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ height: 6, width: 60, background: '#1e293b', borderRadius: 3 }}>
                          <div style={{ height: '100%', width: `${Math.min(a.anomaly_score * 80, 100)}%`, background: '#ef4444', borderRadius: 3 }} />
                        </div>
                        <span style={{ color: '#ef4444', fontWeight: 600 }}>{a.anomaly_score?.toFixed(3)}</span>
                      </div>
                    </td>
                    <td style={{ padding: '8px 12px', color: a.bandwidth_utilization >= 90 ? '#f87171' : '#94a3b8' }}>{a.bandwidth_utilization}%</td>
                    <td style={{ padding: '8px 12px', color: a.latency_ms >= 40 ? '#f87171' : '#94a3b8' }}>{a.latency_ms}ms</td>
                    <td style={{ padding: '8px 12px', color: a.packet_loss_pct >= 3 ? '#f87171' : '#94a3b8' }}>{a.packet_loss_pct}%</td>
                    <td style={{ padding: '8px 12px', color: a.sinr_db <= 0 ? '#f87171' : '#94a3b8' }}>{a.sinr_db}dB</td>
                    <td style={{ padding: '8px 12px', color: a.energy_kw >= 5 ? '#f87171' : '#94a3b8' }}>{a.energy_kw}kW</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
