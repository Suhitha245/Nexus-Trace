import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward, ExternalLink } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { LoadingState } from '../components/common/States';
import { fetchIncidentReplay, fetchIncidents } from '../services/incidentService';
import { useApp } from '../context/AppContext';

export default function IncidentReplay() {
  const navigate = useNavigate();
  const { selectedIncidentId, setSelectedIncidentId, addToast } = useApp();
  const [incidents, setIncidents] = useState([]);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || 'INC-001');
  const [frames, setFrames] = useState([]);
  const [isDemo, setIsDemo] = useState(true);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIncidents()
      .then((d) => setIncidents(d.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setPlaying(false);
    setStepIdx(0);
    setSelectedIncidentId(incidentId);
    fetchIncidentReplay(incidentId)
      .then((res) => {
        setFrames(res.frames || []);
        setIsDemo(Boolean(res.is_demo));
      })
      .catch((err) => addToast(err.message || 'Unable to load replay.', 'error'))
      .finally(() => setLoading(false));
  }, [incidentId, setSelectedIncidentId, addToast]);

  useEffect(() => {
    if (!playing || frames.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [playing, frames.length]);

  const current = frames[stepIdx] || null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Incident Replay</h2>
          <p className="page-description">
            Step chronologically through detection, evidence collection, integrity checks, timeline, graph, hypotheses, challenger, and verdict.
          </p>
        </div>
        <div className="header-actions">
          {isDemo && <StatusBadge status="DEMO" label="DEMO SCENARIO" />}
          <select className="select" value={incidentId} onChange={(e) => setIncidentId(e.target.value)} aria-label="Select incident">
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} — {inc.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="card"><LoadingState rows={4} label="Loading forensic replay frames..." /></div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={stepIdx <= 0}
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx((i) => Math.max(0, i - 1));
                  }}
                >
                  <SkipBack size={14} /> Previous
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (stepIdx >= frames.length - 1) setStepIdx(0);
                    setPlaying((p) => !p);
                  }}
                >
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={stepIdx >= frames.length - 1}
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx((i) => Math.min(frames.length - 1, i + 1));
                  }}
                >
                  Next <SkipForward size={14} />
                </button>
                <span className="mono" style={{ marginLeft: 'auto', fontSize: 12.5, fontWeight: 600 }}>
                  Stage {stepIdx + 1} / {frames.length}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(0, frames.length - 1)}
                value={stepIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setStepIdx(Number(e.target.value));
                }}
                aria-label="Replay timeline slider"
              />
            </div>
          </div>

          {current && (
            <div className="card" style={{ marginBottom: 18, borderLeft: '4px solid var(--primary)' }}>
              <div className="card-header">
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Stage {current.step} · {current.stage}
                  </div>
                  <h3 className="card-title" style={{ marginTop: 2 }}>{current.title}</h3>
                </div>
                <StatusBadge status={current.status} dot />
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Timestamp (UTC): {current.timestamp}
                </div>
                <p style={{ margin: 0, fontSize: 13.5 }}>{current.description}</p>
                {current.evidence_refs?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {current.evidence_refs.map((eid) => (
                      <button
                        key={eid}
                        className="btn btn-secondary btn-sm mono"
                        onClick={() => navigate(`/evidence?selected=${eid}`)}
                      >
                        <ExternalLink size={12} /> {eid}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="metrics-grid">
            {frames.map((f, idx) => (
              <button
                key={f.step}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(idx);
                }}
                className="metric-card"
                style={{
                  textAlign: 'left',
                  borderColor: idx === stepIdx ? 'var(--primary)' : 'var(--border)',
                  background: idx === stepIdx ? 'var(--primary-soft)' : '#fff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                  <span className="agent-step">0{f.step}</span>
                  <StatusBadge status={f.status} />
                </div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{f.stage}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{f.title}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
