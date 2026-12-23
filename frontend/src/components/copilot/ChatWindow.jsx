import React, { useEffect, useRef } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import ChatMessage from './ChatMessage';
import SuggestedQuestions from './SuggestedQuestions';
import TypingIndicator from './TypingIndicator';

export default function ChatWindow({
  messages = [],
  suggestions = [],
  loading = false,
  error = null,
  onRetry,
  onSelectSuggestion,
  onRegenerate,
  onFeedback,
  onNavigateEvidence,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  let lastAssistantIdx = -1;
  messages.forEach((m, idx) => {
    if (m.sender === 'assistant') lastAssistantIdx = idx;
  });

  return (
    <div className="copilot-messages">
      {messages.length === 0 && !loading && (
        <div style={{ margin: 'auto 0', textAlign: 'center', padding: '12px 10px' }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <ShieldAlert size={22} />
          </div>
          <h3 style={{ margin: '0 0 4px', fontSize: 17 }}>NEXUS Copilot</h3>
          <p style={{ margin: '0 auto', maxWidth: 480, fontSize: 13, color: 'var(--text-secondary)' }}>
            Ask evidence-grounded questions about incidents, SHA-256 verification, UTC timelines, competing hypotheses, or service blast radius.
          </p>
          <SuggestedQuestions suggestions={suggestions} onSelect={onSelectSuggestion} disabled={loading} />
        </div>
      )}

      {messages.map((m, idx) => (
        <ChatMessage
          key={m.id}
          msg={m}
          isLastAssistant={idx === lastAssistantIdx}
          onRegenerate={onRegenerate}
          onFeedback={onFeedback}
          onFollowUp={onSelectSuggestion}
          onNavigateEvidence={onNavigateEvidence}
        />
      ))}

      {loading && <TypingIndicator />}

      {error && (
        <div className="notice-banner danger" style={{ marginBottom: 0, justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          {onRetry && (
            <button className="btn btn-secondary btn-sm" onClick={onRetry} type="button">
              <RotateCcw size={13} /> Retry
            </button>
          )}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
