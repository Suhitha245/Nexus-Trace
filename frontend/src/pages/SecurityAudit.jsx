import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Activity, AlertTriangle, Info } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import { fetchAuditLogs, fetchSecurityStatus } from '../services/investigationService';
import { fetchLoginAudits } from '../services/adminService';
import { fetchIntegrityHistory } from '../services/evidenceService';
import { useApp } from '../context/AppContext';

export default function SecurityAudit() {
  const { backendConnected } = useApp();
  const [status, setStatus] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loginAudits, setLoginAudits] = useState([]);
  const [integrityHistory, setIntegrityHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!backendConnected) return;
    setLoading(true);
    Promise.allSettled([
      fetchSecurityStatus(),
      fetchAuditLogs({ page: 1, page_size: 50 }),
      fetchIntegrityHistory({ page: 1, page_size: 50 }),
      fetchLoginAudits({ page: 1, page_size: 30 }),
    ])
      .then(([secRes, auditRes, intRes, loginRes]) => {
        if (secRes.status === 'fulfilled') setStatus(secRes.value);
        if (auditRes.status === 'fulfilled') {
          setAuditLogs(Array.isArray(auditRes.value) ? auditRes.value : auditRes.value.items || []);
        }
        if (intRes.status === 'fulfilled') {
          setIntegrityHistory(Array.isArray(intRes.value) ? intRes.value : intRes.value.items || []);
        }
        if (loginRes.status === 'fulfilled') {
          setLoginAudits(loginRes.value.items || []);
        }
      })
      .finally(() => setLoading(false));
  }, [backendConnected]);

  const securityEvents = auditLogs.filter(
    (log) => log.result === 'DENIED' || log.result === 'MISMATCH' || log.result === 'FAILED'
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Security &amp; Audit</h2>
          <p className="page-description">
            Monitor evidence protection, access control and forensic investigation activity.
          </p>
        </div>
        <StatusBadge status={backendConnected ? 'SUCCESS' : 'WARNING'} label={backendConnected ? 'AUDIT ACTIVE' : 'AWAITING BACKEND'} />
      </div>

      {!backendConnected && (
        <div className="notice-banner warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Audit logs and integrity verification records are never fabricated. Connect the FastAPI backend to inspect live recorded security activity.
          </span>
        </div>
      )}

      {/* Read-only policy */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Lock size={17} color="var(--primary)" />
              Read-Only Access Policy
            </h2>
            <p className="card-subtitle">Approved forensic connector boundaries</p>
          </div>
          <StatusBadge status="SUPPORTED" label="READ-ONLY ENFORCED" />
        </div>
        <div className="card-body">
          <div className="kv-grid">
            <div className="kv-item">
              <span className="kv-label">Infrastructure Mutations</span>
              <span className="kv-value">Disabled (no restarts, deployments, or config changes)</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Database Connector Policy</span>
              <span className="kv-value">{status?.query_policy || 'Approved read-only query allowlist'}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Evidence Storage Protection</span>
              <span className="kv-value">{status?.storage_policy || 'Sandboxed relative keys + path traversal check'}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Hash Algorithm</span>
              <span className="kv-value mono">SHA-256 (Python hashlib + compare_digest)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Integrity History */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h2 className="card-title">
            <ShieldCheck size={17} color="var(--primary)" />
            Evidence Integrity Verification History
          </h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingState rows={4} />
          ) : integrityHistory.length === 0 ? (
            <EmptyState
              title="No verification checks recorded yet"
              description="Run Verify Integrity on any record in Evidence Explorer to populate SHA-256 comparison history."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Evidence ID</th>
                    <th>Original Hash</th>
                    <th>Calculated Hash</th>
                    <th>Result</th>
                    <th>Checked At</th>
                    <th>Actor</th>
                  </tr>
                </thead>
                <tbody>
                  {integrityHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{h.evidence_id}</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{h.expected_hash?.slice(0, 16)}…</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{h.calculated_hash ? `${h.calculated_hash.slice(0, 16)}…` : 'ERROR'}</td>
                      <td><StatusBadge status={h.result} dot /></td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{h.checked_at}</td>
                      <td>{h.checked_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Audit Activity */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Activity size={17} color="var(--primary)" />
            Audit Activity Log
          </h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {auditLogs.length === 0 ? (
            <EmptyState
              title="No audit activity recorded yet"
              description="Recorded user and agent operations will appear here once the backend is connected."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Timestamp (UTC)</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{log.action}</td>
                      <td>{log.actor}</td>
                      <td className="mono">{log.target_type}:{log.target_id}</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{log.timestamp}</td>
                      <td><StatusBadge status={log.result} dot /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Authentication & Login Audit */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Lock size={17} color="var(--primary)" />
            Authentication &amp; Session Audit
          </h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loginAudits.length === 0 ? (
            <EmptyState
              title="No authentication events recorded"
              description="Logins, failures, lockouts, password changes, and registrations appear here."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Identifier</th>
                    <th>Event</th>
                    <th>IP</th>
                    <th>Timestamp (UTC)</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {loginAudits.map((ev) => (
                    <tr key={ev.id}>
                      <td className="mono">{ev.event_id}</td>
                      <td className="mono">{ev.identifier}</td>
                      <td className="mono" style={{ fontWeight: 600 }}>{ev.event_type}</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{ev.ip_address || '—'}</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{ev.timestamp}</td>
                      <td><StatusBadge status={ev.success ? 'SUCCESS' : 'DENIED'} label={ev.success ? 'SUCCESS' : 'FAILED'} dot /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Security Events */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <AlertTriangle size={17} color="var(--danger)" />
            Security Events (Mismatches, Denied &amp; Failed Operations)
          </h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {securityEvents.length === 0 ? (
            <EmptyState
              title="No security alerts recorded"
              description="Failed hash comparisons, denied queries, or unauthorized attempts will be listed here."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Timestamp</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {securityEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="mono">{ev.action}</td>
                      <td>{ev.actor}</td>
                      <td className="mono">{ev.target_type}:{ev.target_id}</td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{ev.timestamp}</td>
                      <td><StatusBadge status={ev.result} dot /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
