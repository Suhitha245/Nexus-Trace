import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';

export default function EvidenceCitationCard({ citation, onNavigate }) {
  const navigate = useNavigate();

  const handleOpen = () => {
    onNavigate?.();
    navigate(`/evidence?selected=${citation.evidence_id}`);
  };

  return (
    <button className="copilot-citation-card" onClick={handleOpen} type="button">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
        <span className="mono" style={{ fontWeight: 700, fontSize: 12, color: 'var(--primary)' }}>
          {citation.evidence_id}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {citation.integrity_status && <StatusBadge status={citation.integrity_status} />}
          <ExternalLink size={12} color="var(--text-muted)" />
        </div>
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
        {citation.name || citation.title}
      </div>
      {citation.source && (
        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
          Source: {citation.source}
          {citation.collected_at ? ` · ${new Date(citation.collected_at).toLocaleTimeString()}` : ''}
        </div>
      )}
      {citation.relevance && (
        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{citation.relevance}</div>
      )}
    </button>
  );
}
