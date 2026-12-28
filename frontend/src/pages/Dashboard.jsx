import React from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  AlertTriangle,
  FileSearch,
  BrainCircuit,
  ShieldCheck,
  Clock,
  GitBranch,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import MetricCard from '../components/dashboard/MetricCard';
import ServiceTable from '../components/dashboard/ServiceTable';
import IncidentCard from '../components/dashboard/IncidentCard';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';

export default function Dashboard() {
  const { dashboard, backendConnected, environmentMode, refreshSystemStatus, addToast } = useApp();

  const counts = dashboard?.counts || {
    monitored_services: 0,
    active_incidents: 0,
    evidence_collected: 0,
    ai_agent_roles: 8,
  };
  const integrity = dashboard?.integrity_summary || {
    total: 0,
    verified: 0,
    pending: 0,
    mismatched: 0,
    error: 0,
  };
  const agents = dashboard?.agents || [];
  const activeIncident = dashboard?.active_incidents?.[0];

  const handleRefresh = async () => {
    const res = await refreshSystemStatus();
    if (res) {
      addToast('Dashboard refreshed from backend API.', 'success');
    } else {
      addToast('Backend not reachable — showing honest demo preview.', 'warning');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Good evening, Investigator.</h2>
          <p className="page-description">
            Monitor infrastructure health and investigate system anomalies.
          </p>
        </div>
        <div className="header-actions">
          <StatusBadge status={environmentMode} dot />
          <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {!backendConnected && (
        <div className="notice-banner warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Awaiting Backend Connection:</strong> Displaying structural preview counts for Phase 2 UI.
            SHA-256 integrity checks and AI agent executions remain pending until the FastAPI backend is connected.
          </span>
        </div>
      )}

      {/* Four Equal-Width KPI Cards */}
      <div className="metrics-grid">
        <MetricCard
          label="Monitored Services"
          value={counts.monitored_services}
          subtitle="API, microservices & database"
          icon={Server}
          tone="info"
        />
        <MetricCard
          label="Active Incidents"
          value={counts.active_incidents}
          subtitle={activeIncident ? `${activeIncident.incident_id} · ${activeIncident.severity}` : 'No active alerts'}
          icon={AlertTriangle}
          tone="danger"
        />
        <MetricCard
          label="Evidence Collected"
          value={counts.evidence_collected}
          subtitle={backendConnected ? 'Stored with provenance' : 'Simulated demo records'}
          icon={FileSearch}
          tone="warning"
        />
        <MetricCard
          label="AI Agent Roles"
          value={counts.ai_agent_roles}
          subtitle="Specialized forensic pipeline"
          icon={BrainCircuit}
          tone="success"
        />
      </div>

      {/* Infrastructure Services & Active Incident */}
      <div className="two-col-grid">
        <ServiceTable services={dashboard?.services || []} />

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Active Incidents</h2>
              <p className="card-subtitle">Prioritized anomalies requiring forensic analysis</p>
            </div>
            <Link to="/investigation" className="btn btn-ghost btn-sm">
              Open Room
            </Link>
          </div>
          <div className="card-body">
            {activeIncident ? (
              <IncidentCard incident={activeIncident} />
            ) : (
              <div className="empty-state" style={{ padding: '28px 16px' }}>
                <div>No active incidents detected.</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Service Response Time Chart (Recharts, DEMO labeled) */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Service Response Latency (ms)</h2>
            <p className="card-subtitle">
              Visualizing current service snapshot latency (DEMO simulated values when in demo mode)
            </p>
          </div>
          <StatusBadge status={environmentMode} />
        </div>
        <div className="card-body" style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={(dashboard?.services || []).map((s) => ({
                name: s.service_name.replace(' Service', ''),
                ms: s.response_time || 0,
                status: s.current_status,
              }))}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                formatter={(val) => [`${val} ms (demo)`, 'Response Time']}
                contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
              />
              <Bar dataKey="ms" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {(dashboard?.services || []).map((s, idx) => {
                  const color =
                    s.current_status === 'Critical'
                      ? '#dc2626'
                      : s.current_status === 'Warning'
                        ? '#d97706'
                        : '#16a34a';
                  return <Cell key={idx} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Evidence Integrity Summary */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ShieldCheck size={17} color="var(--primary)" />
              Evidence Integrity Summary
            </h2>
            <p className="card-subtitle">
              Real server-side SHA-256 verification status (VERIFIED shown only after successful comparison)
            </p>
          </div>
          <Link to="/evidence" className="btn btn-secondary btn-sm">
            Verify in Explorer
          </Link>
        </div>
        <div className="card-body">
          <div className="integrity-stats">
            <div className="integrity-stat">
              <div className="integrity-stat-num">{integrity.total}</div>
              <div className="integrity-stat-label">Total Evidence Records</div>
            </div>
            <div className="integrity-stat" style={{ background: 'var(--success-soft)', borderColor: 'var(--success-border)' }}>
              <div className="integrity-stat-num" style={{ color: 'var(--success)' }}>{integrity.verified}</div>
              <div className="integrity-stat-label">Verified (SHA-256 Matched)</div>
            </div>
            <div className="integrity-stat" style={{ background: 'var(--warning-soft)', borderColor: 'var(--warning-border)' }}>
              <div className="integrity-stat-num" style={{ color: 'var(--warning)' }}>{integrity.pending}</div>
              <div className="integrity-stat-label">Pending Verification</div>
            </div>
            <div className="integrity-stat" style={{ background: integrity.mismatched > 0 ? 'var(--danger-soft)' : '#f8fafc' }}>
              <div
                className="integrity-stat-num"
                style={{ color: integrity.mismatched > 0 ? 'var(--danger)' : 'var(--text-primary)' }}
              >
                {integrity.mismatched}
              </div>
              <div className="integrity-stat-label">Mismatched</div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Agent Pipeline */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">AI Agent Pipeline</h2>
            <p className="card-subtitle">Eight specialized LangGraph agents with evidence-grounding safeguards</p>
          </div>
          <Link to="/investigation" className="btn btn-primary btn-sm">
            Launch Investigation
          </Link>
        </div>
        <div className="card-body">
          <div className="agent-pipeline-grid">
            {agents.map((agent, idx) => (
              <div className="agent-chip" key={agent.agent_name}>
                <div className="agent-chip-top">
                  <span className="agent-step">0{agent.step || idx + 1}</span>
                  <StatusBadge status={agent.execution_status} />
                </div>
                <div className="agent-name">{agent.agent_name}</div>
                <div className="agent-role">{agent.agent_role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: 10 }}>
        <div className="section-label">Quick Actions</div>
      </div>
      <div className="quick-actions-grid">
        <Link to="/evidence" className="quick-action-card">
          <span className="quick-action-icon">
            <FileSearch size={18} />
          </span>
          <div>
            <div className="quick-action-title">Evidence Explorer</div>
            <div className="quick-action-desc">Search, inspect &amp; verify collected records</div>
          </div>
        </Link>
        <Link to="/timeline" className="quick-action-card">
          <span className="quick-action-icon">
            <Clock size={18} />
          </span>
          <div>
            <div className="quick-action-title">Incident Timeline</div>
            <div className="quick-action-desc">UTC-normalized chronological sequence</div>
          </div>
        </Link>
        <Link to="/graph" className="quick-action-card">
          <span className="quick-action-icon">
            <GitBranch size={18} />
          </span>
          <div>
            <div className="quick-action-title">Relationship Graph</div>
            <div className="quick-action-desc">Explore service &amp; evidence links</div>
          </div>
        </Link>
        <Link to="/investigation" className="quick-action-card">
          <span className="quick-action-icon">
            <BrainCircuit size={18} />
          </span>
          <div>
            <div className="quick-action-title">Investigation Room</div>
            <div className="quick-action-desc">Run agents, hypotheses &amp; challenger</div>
          </div>
        </Link>
      </div>
    </div>
  );
}
