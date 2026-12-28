import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, ExternalLink, Clock, AlertTriangle, Info } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import { fetchIncidents, fetchTimeline } from '../services/incidentService';
import { PREVIEW_INCIDENTS, PREVIEW_TIMELINE } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';

export default function IncidentTimeline() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedIncidentId, setSelectedIncidentId } = useApp();

  const [incidents, setIncidents] = useState(PREVIEW_INCIDENTS);
  const [incidentId, setIncidentId] = useState(searchParams.get('incident') || selectedIncidentId || 'INC-001');
  const [events, setEvents] = useState([]);
  const [unplaced, setUnplaced] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingPreview, setUsingPreview] = useState(false);

  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchIncidents()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.items || [];
        if (list.length) setIncidents(list);
      })
      .catch(() => setIncidents(PREVIEW_INCIDENTS));
  }, []);

  useEffect(() => {
    setLoading(true);
    setSelectedIncidentId(incidentId);
    fetchTimeline(incidentId)
      .then((data) => {
        setEvents(data.events || []);
        setUnplaced(data.missing_timestamp_events || []);
        setUsingPreview(false);
      })
      .catch(() => {
        setEvents(PREVIEW_TIMELINE.filter((e) => e.incident_id === incidentId || incidentId === 'INC-001'));
        setUnplaced([]);
        setUsingPreview(true);
      })
      .finally(() => setLoading(false));
  }, [incidentId, setSelectedIncidentId]);

  const services = useMemo(() => [...new Set(events.map((e) => e.source).filter(Boolean))], [events]);
  const categories = useMemo(() => [...new Set(events.map((e) => e.event_category).filter(Boolean))], [events]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (serviceFilter !== 'ALL' && e.source !== serviceFilter) return false;
      if (categoryFilter !== 'ALL' && e.event_category !== categoryFilter) return false;
      if (dateFilter && (!e.timestamp || !e.timestamp.startsWith(dateFilter))) return false;
      return true;
    });
  }, [events, serviceFilter, categoryFilter, dateFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Incident Timeline</h2>
          <p className="page-description">
            Reconstruct the sequence of events using collected forensic evidence.
          </p>
        </div>
        <div className="header-actions">
          <StatusBadge status={usingPreview ? 'DEMO' : 'INFO'} label={usingPreview ? 'SIMULATED TIMESTAMPS' : 'UTC NORMALIZED'} />
        </div>
      </div>

      {usingPreview && (
        <div className="notice-banner warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Showing simulated UTC preview timestamps (DEMO). Connect the FastAPI backend to run deterministic timestamp normalization and clock-skew detection.
          </span>
        </div>
      )}

      <div className="filter-bar">
        <select
          className="select"
          value={incidentId}
          onChange={(e) => setIncidentId(e.target.value)}
          aria-label="Select incident"
        >
          {incidents.map((inc) => (
            <option key={inc.incident_id} value={inc.incident_id}>
              {inc.incident_id} — {inc.title}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          style={{ width: 'auto' }}
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />
        <select
          className="select"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          aria-label="Filter by service"
        >
          <option value="ALL">All Services</option>
          {services.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">
          <LoadingState rows={5} label="Reconstructing chronological sequence..." />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Clock}
            title="No timeline events match filters"
            description="Try clearing the date, service, or category filter."
          />
        </div>
      ) : (
        <div className="timeline-list">
          {filtered.map((evt) => {
            const expanded = expandedId === evt.event_id;
            const dotTone =
              evt.event_category === 'error'
                ? 'danger'
                : evt.event_category === 'anomaly' || evt.event_category === 'latency'
                  ? 'warning'
                  : '';

            return (
              <div className="timeline-item" key={evt.event_id}>
                <span className={`timeline-dot ${dotTone}`} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                        {evt.event_id}
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {evt.timestamp ? new Date(evt.timestamp).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : 'Timestamp missing'}
                      </span>
                      <span className="badge badge-neutral">{evt.source}</span>
                      <span className="badge badge-info">{evt.event_category}</span>
                      {evt.timestamp_metadata?.is_demo && <StatusBadge status="DEMO" />}
                      {evt.timestamp_metadata?.clock_skew_warning && (
                        <StatusBadge status="Warning" label="Clock skew risk" />
                      )}
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {evt.description}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {evt.evidence_id && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/evidence?selected=${evt.evidence_id}`)}
                      >
                        <ExternalLink size={13} /> {evt.evidence_id}
                      </button>
                    )}
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setExpandedId(expanded ? null : evt.event_id)}
                      aria-label="Toggle event details"
                    >
                      {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <div className="kv-grid">
                      <div className="kv-item">
                        <span className="kv-label">Original Timezone</span>
                        <span className="kv-value mono">{evt.timestamp_metadata?.original_timezone || 'Not recorded'}</span>
                      </div>
                      <div className="kv-item">
                        <span className="kv-label">Timestamp Quality</span>
                        <span className="kv-value">{evt.timestamp_metadata?.quality || 'UNKNOWN'}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {unplaced.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <AlertTriangle size={16} color="var(--warning)" />
                Events With Missing / Uncertain Timestamps
              </h3>
              <p className="card-subtitle">
                Kept separate rather than fabricating a sequence
              </p>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {unplaced.map((evt) => (
              <div key={evt.event_id} className="hash-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span>
                  <strong>{evt.event_id}</strong> ({evt.source}): {evt.description}
                </span>
                {evt.evidence_id && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`/evidence?selected=${evt.evidence_id}`)}
                  >
                    {evt.evidence_id}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
