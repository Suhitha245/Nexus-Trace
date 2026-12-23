import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

export default function InvestigationContext({
  incident,
  services = [],
  hypotheses = [],
  verdict = null,
  agents = [],
  evidenceCount = 0,
}) {
  return (
    <div className="copilot-panel copilot-context-panel">
      <div className="card-header" style={{ padding: '12px 16px' }}>
        <span style={{ fontWeight: 600, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldAlert size={15} color="var(--primary)" />
          Investigation Context
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!incident ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            General conversation mode active. Select an incident from the header dropdown to bind live evidence, timeline, and hypotheses.
          </div>
        ) : (
          <>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                <span className="mono" style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--primary)' }}>
                  {incident.incident_id}
                </span>
                <StatusBadge status={incident.severity} />
                <StatusBadge status={incident.status} dot />
              </div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{incident.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                {incident.description}
              </div>
            </div>

            <div className="kv-grid" style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div className="kv-item">
                <span className="kv-label">Evidence Count</span>
                <span className="kv-value">{evidenceCount}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Verdict Status</span>
                <span className="kv-value">{verdict?.outcome || 'Pending Run'}</span>
              </div>
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div className="section-label">Related Services</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {services.map((s) => (
                  <div
                    key={s.service_name}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}
                  >
                    <span>{s.service_name}</span>
                    <StatusBadge status={s.current_status} />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div className="section-label">Leading Hypotheses ({hypotheses.length})</div>
              {hypotheses.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Not generated yet.{' '}
                  <Link to={`/investigation/${incident.incident_id}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                    Open Investigation Room
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {hypotheses.slice(0, 3).map((h) => (
                    <div key={h.hypothesis_id} className="hash-box" style={{ padding: '7px 9px', fontSize: 11.5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                        <span>{h.hypothesis_id}</span>
                        <span>{Number(h.support_score).toFixed(0)}/100</span>
                      </div>
                      <div>{h.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div className="section-label">Pipeline Agents</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {agents.slice(0, 8).map((a) => (
                  <div key={a.agent_name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span style={{ color: 'var(--text-primary)' }}>{a.agent_name}</span>
                    <StatusBadge status={a.execution_status} />
                  </div>
                ))}
              </div>
            </div>

            <Link to={`/investigation/${incident.incident_id}`} className="btn btn-secondary btn-sm">
              <ExternalLink size={13} /> Open Investigation Room
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
