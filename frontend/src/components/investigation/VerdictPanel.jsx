import React from 'react';
import { Scale, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

export default function VerdictPanel({ verdict }) {
  if (!verdict) return null;

  const OutcomeIcon =
    verdict.outcome === 'SUPPORTED'
      ? CheckCircle2
      : verdict.outcome === 'PARTIALLY_SUPPORTED'
        ? AlertTriangle
        : HelpCircle;

  return (
    <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Scale size={18} color="var(--primary)" />
            Forensic Verdict
          </h2>
          <p className="card-subtitle">
            Explainable synthesis combining evidence, integrity checks, timeline, and Challenger Agent findings
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <OutcomeIcon size={18} color="var(--primary)" />
          <StatusBadge status={verdict.outcome} dot />
        </div>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-primary)' }}>
          {verdict.summary}
        </div>

        <div className="kv-grid">
          <div className="kv-item">
            <span className="kv-label">Leading Hypothesis</span>
            <span className="kv-value mono">{verdict.leading_hypothesis_id || 'None (Inconclusive)'}</span>
          </div>
          <div className="kv-item">
            <span className="kv-label">Root-Cause Alignment Score*</span>
            <span className="kv-value">
              {verdict.support_score != null ? `${Number(verdict.support_score).toFixed(0)} / 100` : 'N/A'}
            </span>
          </div>
        </div>

        <div className="kv-grid">
          <div>
            <div className="section-label">Supporting Evidence</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(verdict.supporting_evidence || []).length ? (
                verdict.supporting_evidence.map((id) => (
                  <span key={id} className="badge badge-success mono">{id}</span>
                ))
              ) : (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None cited</span>
              )}
            </div>
          </div>
          <div>
            <div className="section-label">Contradictory Evidence</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(verdict.contradictory_evidence || []).length ? (
                verdict.contradictory_evidence.map((id) => (
                  <span key={id} className="badge badge-danger mono">{id}</span>
                ))
              ) : (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None recorded</span>
              )}
            </div>
          </div>
        </div>

        {(verdict.limitations || []).length > 0 && (
          <div>
            <div className="section-label">Confidence Limitations</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {verdict.limitations.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {(verdict.recommendations || []).length > 0 && (
          <div>
            <div className="section-label">Recommended Next Investigative Actions</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-primary)' }}>
              {verdict.recommendations.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          *Support scores measure evidence-alignment heuristics only and are not calibrated statistical probabilities.
        </div>
      </div>
    </div>
  );
}
