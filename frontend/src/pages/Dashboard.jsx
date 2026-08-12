// src/pages/Dashboard.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { Activity, Wifi, Zap, Server, Users, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { KPICard, AlertBadge } from '../components/KPICard';
import { BandwidthTrendChart, StatusPieChart, CellHealthRadar, EnergyChart } from '../components/Charts';
import { fetchOverview } from '../utils/api';

const Section = ({ title, children, action }) => (
  <div style={{ background: 'linear-gradient(135deg, #111827 0%, #0d1117 100%)', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
      <h3 style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0' }}>{title}</h3>
      {action}
    </div>
    {children}
  </div>
);

export default function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await fetchOverview(24);
      setData(res.data);
      setLastUpdated(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); const id = setInterval(load, 30000); return () => clearInterval(id); }, [load]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
      <div style={{ textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📡</div>
        <div>Analyzing network data…</div>
      </div>
    </div>
  );

  const s = data?.network_summary || {};
  const cells = data?.cells || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>Network Overview</h2>
          <p style={{ color: '#64748b', fontSize: 13 }}>
            Live analysis of {cells.length} 5G cells · Last updated: {lastUpdated?.toLocaleTimeString() || '—'}
          </p>
        </div>
        <button onClick={load} style={{
          padding: '8px 18px', borderRadius: 8, border: '1px solid #334155',
          background: '#1e293b', color: '#94a3b8', cursor: 'pointer', fontSize: 13,
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          ↻ Refresh
        </button>
      </div>

      {/* KPI Row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        <KPICard title="Network Health" value={s.avg_health_score} unit="/100"
          subtitle="Weighted KPI average" icon={Activity}
          color={s.avg_health_score >= 80 ? '#22c55e' : s.avg_health_score >= 55 ? '#f59e0b' : '#ef4444'} />
        <KPICard title="Avg Bandwidth" value={s.avg_bandwidth_utilization} unit="%"
          subtitle="Across all cells" icon={Wifi}
          color={s.avg_bandwidth_utilization >= 90 ? '#ef4444' : s.avg_bandwidth_utilization >= 70 ? '#f59e0b' : '#3b82f6'} />
        <KPICard title="Avg Latency" value={s.avg_latency_ms} unit="ms"
          subtitle="End-to-end" icon={Zap}
          color={s.avg_latency_ms >= 40 ? '#ef4444' : s.avg_latency_ms >= 20 ? '#f59e0b' : '#22c55e'} />
        <KPICard title="Total UEs" value={s.total_connected_ues?.toLocaleString()} unit=""
          subtitle="Connected devices" icon={Users} color="#8b5cf6" />
        <KPICard title="Throughput" value={s.total_throughput_gbps} unit="Gbps"
          subtitle="Network aggregate" icon={TrendingUp} color="#06b6d4" />
        <KPICard title="Avg Energy" value={s.avg_energy_kw} unit="kW"
          subtitle="Per cell" icon={Server}
          color={s.avg_energy_kw >= 5 ? '#ef4444' : s.avg_energy_kw >= 4 ? '#f59e0b' : '#22c55e'} />
      </div>

      {/* Alert summary */}
      <Section title="Alert Summary">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          <AlertBadge priority="Critical" count={s.critical_alerts || 0} />
          <AlertBadge priority="Warning"  count={s.warning_alerts  || 0} />
          <AlertBadge priority="Info"     count={s.info_alerts     || 0} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px',
            background: '#0f2a1a', border: '1px solid #22c55e40', borderRadius: 8 }}>
            <CheckCircle size={16} color="#22c55e" />
            <span style={{ fontSize: 13, color: '#94a3b8' }}>Healthy Cells</span>
            <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 16, color: '#4ade80' }}>{s.healthy_cells_count || 0}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px',
            background: '#2a0a0a', border: '1px solid #ef444440', borderRadius: 8 }}>
            <AlertTriangle size={16} color="#ef4444" />
            <span style={{ fontSize: 13, color: '#94a3b8' }}>Critical Cells</span>
            <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 16, color: '#f87171' }}>{s.critical_cells_count || 0}</span>
          </div>
        </div>
        {(data?.critical_cells?.length > 0 || data?.degraded_cells?.length > 0) && (
          <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {data.critical_cells?.map(cid => (
              <span key={cid} onClick={() => onNavigate && onNavigate('cells', cid)}
                style={{ padding: '3px 10px', borderRadius: 12, background: '#2a0a0a', border: '1px solid #ef444460',
                  color: '#f87171', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                ⚠ {cid}
              </span>
            ))}
            {data.degraded_cells?.map(cid => (
              <span key={cid} onClick={() => onNavigate && onNavigate('cells', cid)}
                style={{ padding: '3px 10px', borderRadius: 12, background: '#2a1f0a', border: '1px solid #f59e0b60',
                  color: '#fbbf24', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                ⚡ {cid}
              </span>
            ))}
          </div>
        )}
      </Section>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        <Section title="24-Hour Traffic Trend (Bandwidth & Latency)">
          <BandwidthTrendChart data={data?.hourly_trend || []} />
        </Section>
        <Section title="Cell Status Distribution">
          <StatusPieChart
            healthy={s.healthy_cells_count || 0}
            degraded={s.degraded_cells_count || 0}
            critical={s.critical_cells_count || 0}
          />
        </Section>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <Section title="Cell KPI Radar (Top 6 Cells)">
          <CellHealthRadar cells={cells} />
        </Section>
        <Section title="Hourly Energy Consumption">
          <EnergyChart data={data?.hourly_trend || []} />
        </Section>
      </div>

      {/* Anomaly Summary */}
      {data?.anomaly_summary?.length > 0 && (
        <Section title="🔍 Anomaly Detection Highlights">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.anomaly_summary.map((a, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 16px', background: '#1a0a0a', borderRadius: 8,
                border: '1px solid #ef444430',
              }}>
                <span style={{ color: '#f87171', fontWeight: 600 }}>{a.cell_id}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ height: 6, width: 80, background: '#1e293b', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${Math.min(a.anomaly_score * 80, 100)}%`, background: '#ef4444', borderRadius: 3 }} />
                  </div>
                  <span style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>Score: {a.anomaly_score?.toFixed(3)}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
