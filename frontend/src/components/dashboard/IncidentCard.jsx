import React from 'react';
import { Clock, FileSearch, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function IncidentCard({ incident }) {
  const navigate = useNavigate();
  const { setSelectedIncidentId } = useApp();

  if (!incident) return null;

  const handleInvestigate = () => {
    setSelectedIncidentId(incident.incident_id);
    navigate(`/investigation/${incident.incident_id}`);
  };

  return (
    <div className="incident-box">
      <div className="incident-box-head">
        <div>
          <div className="incident-id-row">
            <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--danger)' }}>
              {incident.incident_id}
            </span>
            <StatusBadge status={incident.severity} />
            {incident.is_demo && <StatusBadge status="DEMO" />}
          </div>
          <h3 className="incident-title">{incident.title}</h3>
        </div>
        <StatusBadge status={incident.status} dot />
      </div>

      <p className="incident-desc">{incident.description}</p>

      <div className="incident-meta-row">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Clock size={13} />
          Detected: {incident.detected_at ? new Date(incident.detected_at).toLocaleString() : 'Unknown'}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <FileSearch size={13} />
          {incident.evidence_count ?? 0} evidence records
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/evidence')}>
          View Evidence
        </button>
        <button className="btn btn-primary btn-sm" onClick={handleInvestigate}>
          Investigate <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
