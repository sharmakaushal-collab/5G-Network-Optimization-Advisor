// src/pages/CellsPage.jsx
import React, { useEffect, useState } from 'react';
import { fetchCells, fetchCell } from '../utils/api';
import CellTable from '../components/CellTable';
import RecommendationPanel from '../components/RecommendationPanel';
import { CellDetailChart } from '../components/Charts';
import { HealthBar } from '../components/KPICard';

const MetricRow = ({ label, value, unit, color }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1e293b' }}>
    <span style={{ color: '#64748b', fontSize: 13 }}>{label}</span>
    <span style={{ fontWeight: 600, color: color || '#e2e8f0', fontSize: 13 }}>{value} {unit}</span>
  </div>
);

export default function CellsPage({ initialCell }) {
  const [cells, setCells] = useState([]);
  const [selectedId, setSelectedId] = useState(initialCell || null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCells().then(r => { setCells(r.data.cells); setLoading(false); }).catch(console.error);
  }, []);

  useEffect(() => {
    if (initialCell) setSelectedId(initialCell);
  }, [initialCell]);

  useEffect(() => {
    if (!selectedId) return;
    setLoadingDetail(true);
    fetchCell(selectedId).then(r => { setDetail(r.data); setLoadingDetail(false); }).catch(console.error);
  }, [selectedId]);

  if (loading) return <div style={{ color: '#64748b', padding: 40, textAlign: 'center' }}>Loading cells…</div>;

  return (
    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
      {/* Left: Cell list */}
      <div style={{ flex: '1 1 600px', minWidth: 0 }}>
        <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9', marginBottom: 18 }}>
            Cell Towers ({cells.length})
          </h2>
          <CellTable cells={cells} onSelect={setSelectedId} />
        </div>
      </div>

      {/* Right: Cell detail */}
      {selectedId && (
        <div style={{ flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {loadingDetail ? (
            <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 40, textAlign: 'center', color: '#64748b' }}>
              Loading {selectedId}…
            </div>
          ) : detail && (
            <>
              {/* Header */}
              <div style={{ background: 'linear-gradient(135deg, #111827 0%, #1a2035 100%)', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#60a5fa' }}>{selectedId}</h3>
                    <span style={{ fontSize: 12, color: '#64748b' }}>Band: {detail.snapshot?.band} · Lat: {detail.snapshot?.lat?.toFixed(4)}, Lon: {detail.snapshot?.lon?.toFixed(4)}</span>
                  </div>
                  <span style={{
                    padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                    background: detail.health?.status === 'Healthy' ? '#0f2a1a' : detail.health?.status === 'Critical' ? '#2a0a0a' : '#2a1f0a',
                    color:      detail.health?.status === 'Healthy' ? '#4ade80' : detail.health?.status === 'Critical' ? '#f87171' : '#fbbf24',
                    border:     `1px solid ${detail.health?.status === 'Healthy' ? '#22c55e40' : detail.health?.status === 'Critical' ? '#ef444440' : '#f59e0b40'}`,
                  }}>
                    {detail.health?.status}
                  </span>
                </div>
                <HealthBar score={detail.health?.overall_health || 0} />
              </div>

              {/* Metrics */}
              <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                <h4 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12 }}>Current KPIs</h4>
                <MetricRow label="Bandwidth Utilization" value={detail.snapshot?.bandwidth_utilization} unit="%"
                  color={detail.snapshot?.bandwidth_utilization >= 90 ? '#f87171' : detail.snapshot?.bandwidth_utilization >= 70 ? '#fbbf24' : '#4ade80'} />
                <MetricRow label="Latency" value={detail.snapshot?.latency_ms} unit="ms"
                  color={detail.snapshot?.latency_ms >= 40 ? '#f87171' : detail.snapshot?.latency_ms >= 20 ? '#fbbf24' : '#4ade80'} />
                <MetricRow label="Packet Loss" value={detail.snapshot?.packet_loss_pct} unit="%"
                  color={detail.snapshot?.packet_loss_pct >= 3 ? '#f87171' : detail.snapshot?.packet_loss_pct >= 1 ? '#fbbf24' : '#4ade80'} />
                <MetricRow label="SINR" value={detail.snapshot?.sinr_db} unit="dB" />
                <MetricRow label="RSRP" value={detail.snapshot?.rsrp_dbm} unit="dBm" />
                <MetricRow label="Connected UEs" value={detail.snapshot?.connected_ues} unit="" />
                <MetricRow label="Throughput" value={detail.snapshot?.throughput_gbps} unit="Gbps" color="#4ade80" />
                <MetricRow label="Energy" value={detail.snapshot?.energy_kw} unit="kW"
                  color={detail.snapshot?.energy_kw >= 5 ? '#f87171' : detail.snapshot?.energy_kw >= 4 ? '#fbbf24' : '#4ade80'} />
                <MetricRow label="Spectral Efficiency" value={detail.snapshot?.spec_efficiency} unit="bits/s/Hz" />
                <MetricRow label="Handover Success" value={detail.snapshot?.handover_success_rate} unit="%" />
              </div>

              {/* Timeseries chart */}
              {detail.timeseries?.length > 0 && (
                <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                  <h4 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 12 }}>24-Hour Trend</h4>
                  <CellDetailChart timeseries={detail.timeseries} />
                </div>
              )}

              {/* Recommendations */}
              <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                <h4 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>
                  AI Recommendations ({detail.recommendations?.length || 0})
                </h4>
                <RecommendationPanel recommendations={detail.recommendations} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
