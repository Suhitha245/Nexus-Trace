import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import FloatingCopilotDrawer from '../copilot/FloatingCopilotDrawer';
import { ToastContainer } from '../common/Feedback';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { PREVIEW_EVIDENCE } from '../../data/demoPreviewData';

const ROUTE_META = [
  { match: (p) => p === '/', section: 'Workspace', title: 'System Overview' },
  { match: (p) => p.startsWith('/evidence'), section: 'Workspace', title: 'Evidence Explorer' },
  { match: (p) => p.startsWith('/timeline'), section: 'Workspace', title: 'Incident Timeline' },
  { match: (p) => p.startsWith('/graph'), section: 'Workspace', title: 'Relationship Graph' },
  { match: (p) => p.startsWith('/investigation'), section: 'Investigation', title: 'Investigation Room' },
  { match: (p) => p.startsWith('/replay'), section: 'Investigation', title: 'Incident Replay' },
  { match: (p) => p.startsWith('/blast-radius'), section: 'Investigation', title: 'Blast Radius Analysis' },
  { match: (p) => p.startsWith('/benchmarking'), section: 'Investigation', title: 'Investigation Benchmarking' },
  { match: (p) => p.startsWith('/copilot'), section: 'Investigation', title: 'NEXUS Copilot' },
  { match: (p) => p.startsWith('/reports'), section: 'Reporting', title: 'Forensic Reports' },
  { match: (p) => p.startsWith('/passports/verify'), section: 'Reporting', title: 'Passport Verification' },
  { match: (p) => p.startsWith('/passports'), section: 'Reporting', title: 'Forensic Trust Passports' },
  { match: (p) => p.startsWith('/admin/users'), section: 'Administration', title: 'User Management' },
  { match: (p) => p.startsWith('/security'), section: 'Administration', title: 'Security & Audit' },
  { match: (p) => p.startsWith('/settings'), section: 'Administration', title: 'Settings' },
  { match: (p) => p.startsWith('/profile'), section: 'Account', title: 'Profile & Password' },
];

const QUICK_NAV = [
  { label: 'Overview Dashboard', path: '/', category: 'Page' },
  { label: 'Evidence Explorer', path: '/evidence', category: 'Page' },
  { label: 'Incident Timeline', path: '/timeline', category: 'Page' },
  { label: 'Relationship Graph', path: '/graph', category: 'Page' },
  { label: 'Investigation Room', path: '/investigation', category: 'Page' },
  { label: 'AI Copilot', path: '/copilot', category: 'Page' },
  { label: 'Forensic Reports', path: '/reports', category: 'Page' },
  { label: 'Security & Audit', path: '/security', category: 'Page' },
  { label: 'INC-001 – Database Connection Pool Saturation', path: '/investigation/INC-001', category: 'Incident' },
  ...PREVIEW_EVIDENCE.map((ev) => ({
    label: `${ev.evidence_id} – ${ev.title} (${ev.source})`,
    path: `/evidence?selected=${ev.evidence_id}`,
    category: 'Evidence',
  })),
];

export default function AppLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { toasts, dismissToast, searchOpen, setSearchOpen } = useApp();
  const { hasRole } = useAuth();

  const meta = ROUTE_META.find((r) => r.match(location.pathname)) || ROUTE_META[0];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_NAV.slice(0, 8);
    return QUICK_NAV.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-container">
        <Topbar
          breadcrumbSection={meta.section}
          pageTitle={meta.title}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="page-content">{children}</main>
      </div>

      {searchOpen && (
        <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)', gap: 10 }}>
              <Search size={17} color="var(--text-muted)" />
              <input
                autoFocus
                className="input"
                style={{ border: 'none', boxShadow: 'none', padding: 0, height: 32 }}
                placeholder="Jump to page, incident (INC-001), or evidence (EVD-001)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="icon-btn" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X size={15} />
              </button>
            </div>
            <div style={{ maxHeight: 340, overflowY: 'auto', padding: 8 }}>
              {results.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
                  No matching pages or records.
                </div>
              ) : (
                results.map((item) => (
                  <button
                    key={`${item.category}-${item.path}`}
                    onClick={() => {
                      navigate(item.path);
                      setSearchOpen(false);
                      setQuery('');
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      color: 'var(--text-primary)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--page-bg)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="badge badge-neutral">{item.category}</span>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{item.label}</span>
                    </span>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      {hasRole('Investigator', 'Administrator') && <FloatingCopilotDrawer />}
    </div>
  );
}
