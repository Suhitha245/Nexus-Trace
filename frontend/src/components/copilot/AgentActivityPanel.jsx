import React from 'react';
import { Cpu } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

export default function AgentActivityPanel({ agents = [] }) {
  if (!agents.length) return null;

  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
      <div
        className="section-label"
        style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}
      >
        <Cpu size={12} /> Contributing Forensic Agents ({agents.length})
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {agents.map((a) => (
          <div
            key={a.name}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: '#f8fafc',
              fontSize: 11.5,
            }}
            title={a.note || a.status}
          >
            <span style={{ fontWeight: 600 }}>{a.name}</span>
            <StatusBadge
              status={a.status === 'completed' ? 'COMPLETED' : a.status === 'unavailable' ? 'Waiting' : a.status}
              label={a.status}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
