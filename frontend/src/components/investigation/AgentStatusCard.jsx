import React from 'react';
import StatusBadge from '../common/StatusBadge';

export default function AgentStatusCard({ agent, index }) {
  const durationLabel =
    agent.duration_ms != null ? `${(agent.duration_ms / 1000).toFixed(2)}s` : '—';

  return (
    <div className="card" style={{ borderRadius: 10 }}>
      <div className="card-body" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="agent-step">0{agent.step || index + 1}</span>
            <strong style={{ fontSize: 13.5 }}>{agent.agent_name}</strong>
          </div>
          <StatusBadge status={agent.execution_status} dot />
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{agent.agent_role}</div>

        <div className="kv-grid" style={{ gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
          <div className="kv-item">
            <span className="kv-label">Duration</span>
            <span className="kv-value mono" style={{ fontSize: 12 }}>{durationLabel}</span>
          </div>
          <div className="kv-item">
            <span className="kv-label">Mode</span>
            <span className="kv-value" style={{ fontSize: 12 }}>{agent.reasoning_mode || 'Pending'}</span>
          </div>
        </div>

        {(agent.input_summary || agent.output_summary) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
            {agent.input_summary && (
              <div className="hash-box" style={{ padding: '6px 8px', fontSize: 11 }}>
                <strong>In:</strong>{' '}
                {typeof agent.input_summary === 'string'
                  ? agent.input_summary
                  : JSON.stringify(agent.input_summary)}
              </div>
            )}
            {agent.output_summary && (
              <div className="hash-box" style={{ padding: '6px 8px', fontSize: 11 }}>
                <strong>Out:</strong>{' '}
                {typeof agent.output_summary === 'string'
                  ? agent.output_summary
                  : JSON.stringify(agent.output_summary)}
              </div>
            )}
          </div>
        )}

        {agent.error_message && (
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--danger)',
              background: 'var(--danger-soft)',
              border: '1px solid var(--danger-border)',
              borderRadius: 6,
              padding: '6px 8px',
            }}
          >
            {agent.error_message}
          </div>
        )}
      </div>
    </div>
  );
}
