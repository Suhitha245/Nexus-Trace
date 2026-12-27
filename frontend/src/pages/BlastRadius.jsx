import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radar, AlertTriangle, ArrowRight } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { LoadingState } from '../components/common/States';
import { fetchBlastRadius, fetchIncidents, fetchServices } from '../services/incidentService';
import { useApp } from '../context/AppContext';

export default function BlastRadius() {
  const navigate = useNavigate();
  const { selectedIncidentId, setSelectedIncidentId, addToast } = useApp();
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || 'INC-001');
  const [targetService, setTargetService] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([fetchIncidents(), fetchServices()]).then(([iRes, sRes]) => {
      if (iRes.status === 'fulfilled') setIncidents(iRes.value.items || []);
      if (sRes.status === 'fulfilled') setServices(sRes.value || []);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setSelectedIncidentId(incidentId);
    fetchBlastRadius(incidentId, targetService || undefined)
      .then(setData)
      .catch((err) => addToast(err.message || 'Blast radius analysis failed.', 'error'))
      .finally(() => setLoading(false));
  }, [incidentId, targetService, setSelectedIncidentId, addToast]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Blast Radius Analysis</h2>
          <p className="page-description">
            Analyze potential downstream and upstream service impact using NetworkX dependency paths.
          </p>
        </div>
        <div className="header-actions">
          {data?.is_demo && <StatusBadge status="DEMO" />}
          <select className="select" value={incidentId} onChange={(e) => setIncidentId(e.target.value)} aria-label="Select incident">
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} — {inc.title}
              </option>
            ))}
          </select>
          <select className="select" value={targetService} onChange={(e) => setTargetService(e.target.value)} aria-label="Focus service">
            <option value="">Auto (Abnormal Services)</option>
            {services.map((s) => (
              <option key={s.service_name} value={s.service_name}>{s.service_name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="notice-banner warning">
        <AlertTriangle size={16} style={{ flexShrink: 0 }} />
        <span>
          <strong>Non-Causality Notice:</strong> Structural service dependencies identify candidate impact paths only and do not prove actual runtime failure without corroborating evidence.
        </span>
      </div>

      {loading ? (
        <div className="card"><LoadingState rows={4} /></div>
      ) : data && (
        <>
          <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="metric-card">
              <span className="metric-label">Seed / Root Services</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(data.seed_services || []).map((s) => <StatusBadge key={s} status="Critical" label={s} />)}
              </div>
            </div>
            <div className="metric-card">
              <span className="metric-label">Direct Dependents</span>
              <div className="metric-value">{data.direct_dependents?.length || 0}</div>
              <div className="metric-sub">{(data.direct_dependents || []).join(', ') || 'None'}</div>
            </div>
            <div className="metric-card">
              <span className="metric-label">Indirect Dependents</span>
              <div className="metric-value">{data.indirect_dependents?.length || 0}</div>
              <div className="metric-sub">{(data.indirect_dependents || []).join(', ') || 'None'}</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-header">
              <h3 className="card-title"><Radar size={16} color="var(--primary)" /> Dependency Impact Paths</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Candidate Service</th>
                      <th>Dependency Distance</th>
                      <th>Dependency Path</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.dependency_paths || []).map((p, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{p.impacted_candidate}</td>
                        <td>
                          <StatusBadge
                            status={p.hop_distance === 1 ? 'Warning' : 'INFO'}
                            label={p.hop_distance === 1 ? 'Direct (1 hop)' : `Indirect (${p.hop_distance} hops)`}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {p.path.map((node, ni) => (
                              <React.Fragment key={ni}>
                                <span className="badge badge-neutral">{node}</span>
                                {ni < p.path.length - 1 && <ArrowRight size={12} color="var(--text-muted)" />}
                              </React.Fragment>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="two-col-even">
            <div className="card">
              <div className="card-header"><h3 className="card-title">Supporting Evidence</h3></div>
              <div className="card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(data.supporting_evidence || []).map((e) => (
                  <button
                    key={e.evidence_id}
                    className="btn btn-secondary btn-sm mono"
                    onClick={() => navigate(`/evidence?selected=${e.evidence_id}`)}
                  >
                    {e.evidence_id} ({e.source})
                  </button>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-header"><h3 className="card-title">Confidence Limitations</h3></div>
              <div className="card-body">
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  {(data.confidence_limitations || []).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
