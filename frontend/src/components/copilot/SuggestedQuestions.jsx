import React from 'react';
import { Sparkles } from 'lucide-react';

export default function SuggestedQuestions({ suggestions = [], onSelect, disabled = false }) {
  if (!suggestions.length) return null;

  return (
    <div style={{ maxWidth: 760, margin: '12px auto 0' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-secondary)',
        }}
      >
        <Sparkles size={14} color="var(--primary)" />
        Suggested Forensic Questions
      </div>
      <div className="copilot-suggestion-grid">
        {suggestions.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={disabled}
            className="copilot-suggestion-card"
            onClick={() => onSelect(s.prompt)}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>{s.title}</span>
              <span className="badge badge-neutral">{s.category}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
