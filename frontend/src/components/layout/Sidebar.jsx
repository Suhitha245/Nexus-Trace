import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  FileSearch,
  Clock,
  GitBranch,
  BrainCircuit,
  FileText,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const WORKSPACE_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/evidence', label: 'Evidence Explorer', icon: FileSearch },
  { to: '/timeline', label: 'Incident Timeline', icon: Clock },
  { to: '/graph', label: 'Relationship Graph', icon: GitBranch },
  { to: '/investigation', label: 'Investigation Room', icon: BrainCircuit },
  { to: '/copilot', label: 'AI Copilot', icon: MessageCircle },
  { to: '/reports', label: 'Forensic Reports', icon: FileText },
];

const SYSTEM_ITEMS = [
  { to: '/security', label: 'Security & Audit', icon: ShieldCheck },
];

export default function Sidebar({ open, onClose }) {
  const { backendConnected, environmentMode } = useApp();

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <span className="brand-icon">
              <Shield size={19} strokeWidth={2.2} />
            </span>
            <div className="brand-text">
              <span className="brand-name">NEXUS-TRACE</span>
              <span className="brand-sub">Forensics Intelligence</span>
            </div>
          </div>
          <button
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close sidebar"
            style={{ background: 'transparent', borderColor: '#2c415d', color: '#cbd5e1' }}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            <div className="nav-section-label">Workspace</div>
            <div className="nav-list">
              {WORKSPACE_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>

          <div>
            <div className="nav-section-label">System</div>
            <div className="nav-list">
              {SYSTEM_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-mode">
            <span className={`sidebar-dot ${backendConnected && environmentMode === 'LIVE MONITORING' ? 'live' : ''}`} />
            <span>{environmentMode}</span>
          </div>
          <span>
            API: {backendConnected ? 'Connected (Read-Only)' : 'Awaiting backend'}
          </span>
        </div>
      </aside>
    </>
  );
}
