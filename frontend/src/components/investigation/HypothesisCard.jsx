import React from 'react';
import StatusBadge from '../common/StatusBadge';

export default function HypothesisCard({ hypothesis, isLeading = false }) {
  const score = Number(hypothesis.support_score ?? 0);

  return (
    <div
      className="card"
      style={{
        borderColor: isLeading ? 'var(--primary)' : 'var(--border)',
        borderWidth: isLeading ? 1.5 : 1,
      }}
    >
      <div className="card-header" style={{ padding: '14px 18px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
              {hypothesis.hypothesis_id}
            </span>
            {isLeading && <StatusBadge status="SUPPORTED" label="LEADING" />}
          </div>
          <h3 style={{ margin: 0, fontSize: 14.5 }}>{hypothesis.title}</h3>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{score.toFixed(0)}</div>
          <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>alignment score*</div>
        </div>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
        </div>

        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)' }}>{hypothesis.explanation}</p>

        {hypothesis.reasoning && (
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <strong>Reasoning:</strong> {hypothesis.reasoning}
          </div>
        )}

        <div className="kv-grid">
          <div>
            <div className="section-label">Supporting Evidence</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {(hypothesis.supporting_evidence || []).length ? (
                hypothesis.supporting_evidence.map((id) => (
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
              {(hypothesis.contradictory_evidence || []).length ? (
                hypothesis.contradictory_evidence.map((id) => (
                  <span key={id} className="badge badge-danger mono">{id}</span>
                ))
              ) : (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None identified</span>
              )}
            </div>
          </div>
        </div>

        {(hypothesis.missing_evidence || []).length > 0 && (
          <div>
            <div className="section-label">Missing Evidence</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: 'var(--text-secondary)' }}>
              {hypothesis.missing_evidence.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {(hypothesis.limitations || []).length > 0 && (
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', background: '#f8fafc', padding: '8px 10px', borderRadius: 6 }}>
            <strong>Limitations:</strong> {hypothesis.limitations.join(' ')}
          </div>
        )}
      </div>
    </div>
  );
}
