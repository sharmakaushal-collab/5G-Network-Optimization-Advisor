// src/components/Charts.jsx
import React from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, PieChart, Pie,
} from 'recharts';

const DARK_TOOLTIP = {
  contentStyle: { background: '#1a2035', border: '1px solid #334155', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: '#94a3b8' },
  itemStyle: { color: '#e2e8f0' },
};

const TICK_STYLE = { fill: '#64748b', fontSize: 11 };
const GRID_STYLE = { stroke: '#1e293b' };

export function BandwidthTrendChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <defs>
          <linearGradient id="bwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" {...GRID_STYLE} />
        <XAxis dataKey="hour" tickFormatter={h => `${h}:00`} tick={TICK_STYLE} />
        <YAxis tick={TICK_STYLE} />
        <Tooltip {...DARK_TOOLTIP} />
        <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
        <Area type="monotone" dataKey="avg_bw"  name="BW Util %" stroke="#3b82f6" fill="url(#bwGrad)"  strokeWidth={2} dot={false} />
        <Area type="monotone" dataKey="avg_lat" name="Latency ms" stroke="#f59e0b" fill="url(#latGrad)" strokeWidth={2} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function EnergyChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" {...GRID_STYLE} />
        <XAxis dataKey="hour" tickFormatter={h => `${h}:00`} tick={TICK_STYLE} />
        <YAxis tick={TICK_STYLE} />
        <Tooltip {...DARK_TOOLTIP} />
        <Bar dataKey="avg_energy" name="Energy (kW)" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CellHealthRadar({ cells }) {
  if (!cells || cells.length === 0) return null;
  const sample = cells.slice(0, 6);
  const data = [
    { subject: 'Bandwidth',  ...Object.fromEntries(sample.map(c => [c.cell_id, c.bandwidth_score])) },
    { subject: 'Latency',    ...Object.fromEntries(sample.map(c => [c.cell_id, c.latency_score])) },
    { subject: 'Pkt Loss',   ...Object.fromEntries(sample.map(c => [c.cell_id, c.packet_loss_score])) },
    { subject: 'SINR',       ...Object.fromEntries(sample.map(c => [c.cell_id, c.sinr_score])) },
    { subject: 'Energy',     ...Object.fromEntries(sample.map(c => [c.cell_id, c.energy_score])) },
    { subject: 'Handover',   ...Object.fromEntries(sample.map(c => [c.cell_id, c.handover_score])) },
  ];
  const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#1e293b" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
        <Tooltip {...DARK_TOOLTIP} />
        {sample.map((c, i) => (
          <Radar key={c.cell_id} name={c.cell_id} dataKey={c.cell_id}
            stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.1} strokeWidth={2} />
        ))}
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function StatusPieChart({ healthy, degraded, critical }) {
  const data = [
    { name: 'Healthy',  value: healthy,  color: '#22c55e' },
    { name: 'Degraded', value: degraded, color: '#f59e0b' },
    { name: 'Critical', value: critical, color: '#ef4444' },
  ].filter(d => d.value > 0);
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%"
          innerRadius={55} outerRadius={80} paddingAngle={3}
          label={({ name, value }) => `${name}: ${value}`}
          labelLine={{ stroke: '#64748b' }}
        >
          {data.map((d, i) => <Cell key={i} fill={d.color} />)}
        </Pie>
        <Tooltip {...DARK_TOOLTIP} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function CellDetailChart({ timeseries }) {
  const data = timeseries.slice(-24);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" {...GRID_STYLE} />
        <XAxis dataKey="timestamp" tickFormatter={t => t.split('T')[1]?.slice(0,5) || t} tick={TICK_STYLE} />
        <YAxis tick={TICK_STYLE} />
        <Tooltip {...DARK_TOOLTIP} labelFormatter={t => t.split('T').join(' ')} />
        <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
        <Line type="monotone" dataKey="bandwidth_utilization" name="BW %" stroke="#3b82f6" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="latency_ms" name="Latency ms" stroke="#f59e0b" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="packet_loss_pct" name="Pkt Loss %" stroke="#ef4444" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AnomalyScoreChart({ anomalies }) {
  const grouped = {};
  anomalies.forEach(a => {
    if (!grouped[a.cell_id]) grouped[a.cell_id] = [];
    grouped[a.cell_id].push(a.anomaly_score);
  });
  const data = Object.entries(grouped).map(([cell_id, scores]) => ({
    cell_id,
    avg_score: +(scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(3),
    count: scores.length,
  })).sort((a, b) => b.avg_score - a.avg_score);

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, bottom: 5, left: 60 }}>
        <CartesianGrid strokeDasharray="3 3" {...GRID_STYLE} />
        <XAxis type="number" tick={TICK_STYLE} />
        <YAxis dataKey="cell_id" type="category" tick={TICK_STYLE} />
        <Tooltip {...DARK_TOOLTIP} />
        <Bar dataKey="avg_score" name="Anomaly Score" fill="#ef4444" radius={[0, 3, 3, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={`hsl(${0 + i * 8}, 80%, 55%)`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
