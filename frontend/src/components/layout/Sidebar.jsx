import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  FileSearch,
  Clock,
  GitBranch,
  BrainCircuit,
  PlayCircle,
  Radar,
  BarChart3,
  FileText,
  Award,
  CheckSquare,
  MessageCircle,
  ShieldCheck,
  Users,
  Settings as SettingsIcon,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const SECTIONS = [
  {
    label: 'MAIN',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/evidence', label: 'Evidence Explorer', icon: FileSearch, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/timeline', label: 'Incident Timeline', icon: Clock, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/graph', label: 'Relationship Graph', icon: GitBranch, roles: ['Administrator', 'Investigator', 'Viewer'] },
    ],
  },
  {
    label: 'INVESTIGATION',
    items: [
      { to: '/investigation', label: 'Investigation Room', icon: BrainCircuit, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/copilot', label: 'AI Copilot', icon: MessageCircle, roles: ['Administrator', 'Investigator'] },
      { to: '/replay', label: 'Incident Replay', icon: PlayCircle, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/blast-radius', label: 'Blast Radius', icon: Radar, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/benchmarking', label: 'Benchmarking', icon: BarChart3, roles: ['Administrator', 'Investigator'] },
    ],
  },
  {
    label: 'REPORTING',
    items: [
      { to: '/reports', label: 'Forensic Reports', icon: FileText, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/passports', label: 'Trust Passports', icon: Award, roles: ['Administrator', 'Investigator', 'Viewer'] },
      { to: '/passports/verify', label: 'Passport Verification', icon: CheckSquare, roles: ['Administrator', 'Investigator', 'Viewer'] },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/admin/users', label: 'User Management', icon: Users, roles: ['Administrator'] },
      { to: '/security', label: 'Security & Audit', icon: ShieldCheck, roles: ['Administrator'] },
      { to: '/settings', label: 'Settings', icon: SettingsIcon, roles: ['Administrator'] },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  const { backendConnected, environmentMode } = useApp();
  const { user } = useAuth();
  const role = user?.role || 'Viewer';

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
          {SECTIONS.map((sec) => {
            const visible = sec.items.filter((i) => i.roles.includes(role));
            if (visible.length === 0) return null;
            return (
              <div key={sec.label}>
                <div className="nav-section-label">{sec.label}</div>
                <div className="nav-list">
                  {visible.map(({ to, label, icon: Icon, end }) => (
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
            );
          })}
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
