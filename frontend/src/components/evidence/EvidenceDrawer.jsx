import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Copy,
  Clock,
  GitBranch,
  FileCode,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { useApp } from '../../context/AppContext';
import {
  fetchEvidenceCustody,
  fetchEvidenceDetail,
  fetchEvidenceRaw,
  verifyEvidenceIntegrity,
} from '../../services/evidenceService';

export default function EvidenceDrawer({ evidence, onClose, onVerified }) {
  const navigate = useNavigate();
  const { backendConnected, addToast } = useApp();
  const [detail, setDetail] = useState(evidence);
  const [custody, setCustody] = useState(null);
  const [rawContent, setRawContent] = useState(null);
  const [showRaw, setShowRaw] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setDetail(evidence);
    setCustody(null);
    setRawContent(null);
    setShowRaw(false);
    if (!evidence || !backendConnected) return;

    fetchEvidenceDetail(evidence.evidence_id)
      .then((res) => setDetail((prev) => ({ ...prev, ...res })))
      .catch(() => {});
    fetchEvidenceCustody(evidence.evidence_id)
      .then(setCustody)
      .catch(() => {});
  }, [evidence, backendConnected]);

  if (!evidence || !detail) return null;

  const handleCopyHash = async () => {
    if (!detail?.sha256_hash) {
      addToast('No SHA-256 digest computed yet (awaiting backend).', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(detail.sha256_hash);
      addToast(`Copied SHA-256 digest for ${detail.evidence_id}`, 'success');
    } catch {
      addToast('Clipboard copy failed.', 'error');
    }
  };

  const handleViewRaw = async () => {
    if (showRaw) {
      setShowRaw(false);
      return;
    }
    if (!backendConnected) {
      setRawContent(detail?.content_preview || 'No raw content available without backend.');
      setShowRaw(true);
      return;
    }
    try {
      const data = await fetchEvidenceRaw(detail.evidence_id);
      setRawContent(typeof data === 'string' ? data : JSON.stringify(data, null, 2));
      setShowRaw(true);
    } catch (err) {
      addToast(err.message || 'Unable to fetch raw evidence.', 'error');
    }
  };

  const handleVerify = async () => {
    if (!backendConnected) {
      addToast(
        'Backend unavailable. Integrity cannot be verified client-side.',
        'warning'
      );
      return;
    }
    setVerifying(true);
    try {
      const res = await verifyEvidenceIntegrity(detail.evidence_id);
      setDetail((prev) => ({
        ...prev,
        integrity_status: res.result,
        sha256_hash: res.expected_hash || prev.sha256_hash,
        last_verification: res,
      }));
      addToast(
        `${detail.evidence_id} integrity check: ${res.result}`,
        res.result === 'VERIFIED' ? 'success' : 'error'
      );
      onVerified?.(detail.evidence_id, res);
      fetchEvidenceCustody(detail.evidence_id).then(setCustody).catch(() => {});
    } catch (err) {
      addToast(err.message || 'Integrity verification failed.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Evidence details">
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="mono" style={{ fontWeight: 700, fontSize: 13, color: 'var(--primary)' }}>
                {detail.evidence_id}
              </span>
              <StatusBadge status={detail.integrity_status} dot />
              {detail.is_demo && <StatusBadge status="DEMO" />}
            </div>
            <h2 style={{ margin: 0, fontSize: 16.5 }}>{detail.title || detail.source}</h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Source: {detail.source} · Incident: {detail.incident_id}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="kv-grid">
            <div className="kv-item">
              <span className="kv-label">Evidence Type</span>
              <span className="kv-value">{detail.evidence_type}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Collector Identity</span>
              <span className="kv-value mono">{detail.collector_id || 'Unknown'}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Event Timestamp (UTC)</span>
              <span className="kv-value">
                {detail.event_timestamp ? new Date(detail.event_timestamp).toISOString() : 'Missing'}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Collection Timestamp</span>
              <span className="kv-value">
                {detail.collected_at ? new Date(detail.collected_at).toISOString() : 'Unknown'}
              </span>
            </div>
          </div>

          <div>
            <div className="section-label">SHA-256 Digest &amp; Integrity</div>
            <div className="hash-box">
              {detail.sha256_hash || 'Not computed yet — awaiting FastAPI Integrity Agent.'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 6, display: 'flex', gap: 6 }}>
              <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                SHA-256 confirms checked bytes match the stored digest; it does not independently prove original source authenticity.
              </span>
            </div>
          </div>

          <div>
            <div className="section-label">Evidence Content Preview</div>
            <pre className="raw-block">
              {showRaw
                ? rawContent
                : detail.content_preview || 'Click "View Raw Evidence" to inspect exact stored bytes.'}
            </pre>
          </div>

          <div>
            <div className="section-label">Provenance Metadata</div>
            <pre className="hash-box" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(detail.provenance_metadata || {}, null, 2)}
            </pre>
          </div>

          {Array.isArray(detail.related_timeline_events) && detail.related_timeline_events.length > 0 && (
            <div>
              <div className="section-label">Related Timeline Events</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {detail.related_timeline_events.map((evtId) => (
                  <span key={evtId} className="badge badge-info mono">
                    {evtId}
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(detail.related_graph_nodes) && detail.related_graph_nodes.length > 0 && (
            <div>
              <div className="section-label">Related Graph Nodes</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {detail.related_graph_nodes.map((nodeId) => (
                  <span key={nodeId} className="badge badge-neutral mono">
                    {nodeId}
                  </span>
                ))}
              </div>
            </div>
          )}

          {custody && (
            <div>
              <div className="section-label">
                Chain of Custody ({custody.access_history?.length || 0} recorded events)
                {custody.version_changed && ' · VERSION CHANGED'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(custody.access_history || []).slice(-6).reverse().map((ev, i) => (
                  <div key={i} className="hash-box" style={{ fontSize: 11.5, padding: '7px 10px' }}>
                    <strong>{ev.action}</strong> by <span className="mono">{ev.actor}</span> ·{' '}
                    {new Date(ev.timestamp).toLocaleString()}
                    {ev.details && <div style={{ color: 'var(--text-secondary)' }}>{ev.details}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="drawer-footer">
          <button className="btn btn-secondary btn-sm" onClick={handleViewRaw}>
            <FileCode size={14} /> {showRaw ? 'Hide Raw' : 'View Raw Evidence'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleCopyHash}>
            <Copy size={14} /> Copy Hash
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onClose();
              navigate(`/timeline?incident=${detail.incident_id}`);
            }}
          >
            <Clock size={14} /> View Timeline
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onClose();
              navigate(`/graph?incident=${detail.incident_id}&node=${detail.evidence_id}`);
            }}
          >
            <GitBranch size={14} /> View Relationships
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleVerify} disabled={verifying}>
            {verifying ? <RefreshCw size={14} /> : <ShieldCheck size={14} />}
            {verifying ? 'Verifying...' : 'Verify Integrity'}
          </button>
        </div>
      </div>
    </div>
  );
}
