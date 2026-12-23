import React from 'react';

export default function TypingIndicator() {
  return (
    <div className="copilot-msg-row assistant">
      <div
        className="copilot-bubble assistant"
        style={{ width: 'auto', display: 'inline-flex', alignItems: 'center', gap: 10 }}
      >
        <span className="typing-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Analyzing evidence &amp; forensic context...
        </span>
      </div>
    </div>
  );
}
