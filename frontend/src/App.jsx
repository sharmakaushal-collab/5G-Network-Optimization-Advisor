// src/App.jsx
import React, { useState } from 'react';
import { Activity, Wifi, Zap, AlertTriangle, LayoutDashboard } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import CellsPage from './pages/CellsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import AnomaliesPage from './pages/AnomaliesPage';

const NAV_ITEMS = [
  { id: 'dashboard',       label: 'Dashboard',         icon: LayoutDashboard },
  { id: 'cells',           label: 'Cell Towers',        icon: Wifi },
  { id: 'recommendations', label: 'Recommendations',    icon: Zap },
  { id: 'anomalies',       label: 'Anomaly Detection',  icon: AlertTriangle },
];

export default function App() {
  const [page, setPage]           = useState('dashboard');
  const [selectedCell, setSelectedCell] = useState(null);

  function handleNavigate(target, cellId) {
    if (cellId) setSelectedCell(cellId);
    setPage(target);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <header style={{
        background: 'linear-gradient(90deg, #0d1117 0%, #111827 100%)',
        borderBottom: '1px solid #1e293b',
        padding: '0 24px',
        height: 58,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 16 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.2 }}>5G Network</div>
            <div style={{ fontSize: 10, color: '#64748b', lineHeight: 1.2 }}>Optimization Advisor</div>
          </div>
        </div>

        <nav style={{ display: 'flex', gap: 4, flex: 1 }}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => { setPage(id); if (id !== 'cells') setSelectedCell(null); }}
              style={{
                padding: '6px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: page === id ? '#1e3a5f' : 'transparent',
                color:      page === id ? '#60a5fa' : '#64748b',
                fontSize: 13, fontWeight: page === id ? 600 : 400,
                display: 'flex', alignItems: 'center', gap: 7,
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { if (page !== id) e.currentTarget.style.background = '#1e293b'; }}
              onMouseLeave={e => { if (page !== id) e.currentTarget.style.background = 'transparent'; }}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s infinite' }} />
          <span style={{ fontSize: 12, color: '#22c55e', fontWeight: 500 }}>Live</span>
        </div>
      </header>

      {/* Content */}
      <main style={{ flex: 1, padding: '28px 28px', maxWidth: 1400, margin: '0 auto', width: '100%' }}>
        {page === 'dashboard'       && <Dashboard onNavigate={handleNavigate} />}
        {page === 'cells'           && <CellsPage initialCell={selectedCell} />}
        {page === 'recommendations' && <RecommendationsPage />}
        {page === 'anomalies'       && <AnomaliesPage />}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid #1e293b',
        padding: '12px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 11,
        color: '#475569',
      }}>
        <span>5G Network Optimization Advisor — AI-Powered Telecom Analytics</span>
        <span>Problem Statement No. 23 · IBM Internship Project</span>
      </footer>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
