import React, { useMemo, useState } from 'react';
import { Copy, RefreshCw, ThumbsUp, ThumbsDown, Check, Clock } from 'lucide-react';
import EvidenceCitationCard from './EvidenceCitationCard';
import AgentActivityPanel from './AgentActivityPanel';
import HypothesisCard from '../investigation/HypothesisCard';
import StatusBadge from '../common/StatusBadge';

function SimpleMarkdown({ text }) {
  const blocks = useMemo(() => {
    const parts = [];
    const codeRegex = /```([a-zA-Z]*)\n([\s\S]*?)```/g;
    let lastIdx = 0;
    let match;
    while ((match = codeRegex.exec(text || '')) !== null) {
      if (match.index > lastIdx) {
        parts.push({ type: 'text', content: text.slice(lastIdx, match.index) });
      }
      parts.push({ type: 'code', lang: match[1] || 'log', content: match[2] });
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < (text || '').length) {
      parts.push({ type: 'text', content: text.slice(lastIdx) });
    }
    return parts;
  }, [text]);

  const renderInline = (line) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return <strong key={i}>{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return <code key={i}>{tok.slice(1, -1)}</code>;
      }
      if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
        return <em key={i}>{tok.slice(1, -1)}</em>;
      }
      return tok;
    });
  };

  return (
    <div className="copilot-md">
      {blocks.map((block, bIdx) => {
        if (block.type === 'code') {
          return (
            <pre key={bIdx} className="raw-block" style={{ margin: '8px 0', maxHeight: 220 }}>
              {block.content}
            </pre>
          );
        }
        const lines = block.content.split('\n');
        const elements = [];
        let listItems = [];

        const flushList = (key) => {
          if (listItems.length) {
            elements.push(
              <ul key={`ul-${key}`}>
                {listItems.map((li, idx) => (
                  <li key={idx}>{renderInline(li)}</li>
                ))}
              </ul>
            );
            listItems = [];
          }
        };

        lines.forEach((rawLine, idx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(`${bIdx}-${idx}`);
            return;
          }
          if (line.startsWith('### ')) {
            flushList(`${bIdx}-${idx}`);
            elements.push(<h3 key={`${bIdx}-${idx}`}>{renderInline(line.slice(4))}</h3>);
          } else if (line.startsWith('#### ')) {
            flushList(`${bIdx}-${idx}`);
            elements.push(<h4 key={`${bIdx}-${idx}`}>{renderInline(line.slice(5))}</h4>);
          } else if (line.startsWith('- ')) {
            listItems.push(line.slice(2));
          } else {
            flushList(`${bIdx}-${idx}`);
            elements.push(<p key={`${bIdx}-${idx}`}>{renderInline(line)}</p>);
          }
        });
        flushList(`${bIdx}-end`);
        return <React.Fragment key={bIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
}

export default function ChatMessage({
  msg,
  isLastAssistant,
  onRegenerate,
  onFeedback,
  onFollowUp,
  onNavigateEvidence,
}) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState(msg.feedback_rating || null);

  const isUser = msg.sender === 'user';
  const meta = msg.metadata || {};
  const refs = meta.evidence_references || [];
  const hypotheses = meta.hypotheses || [];
  const timelineSummary = meta.timeline_summary || [];
  const agentsUsed = meta.agents_used || [];
  const followUps = meta.follow_up_questions || [];
  const confidence = meta.confidence;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(msg.message || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRate = (val) => {
    setRating(val);
    onFeedback?.(msg.id, val);
  };

  if (isUser) {
    return (
      <div className="copilot-msg-row user">
        <div className="copilot-bubble user">
          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.message}</div>
          {meta.attachment_filename && (
            <div style={{ marginTop: 6, fontSize: 11.5, opacity: 0.9 }}>
              Attached: {meta.attachment_filename}
            </div>
          )}
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
          {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
        </span>
      </div>
    );
  }

  return (
    <div className="copilot-msg-row assistant">
      <div className="copilot-bubble assistant">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <strong style={{ fontSize: 12.5, color: 'var(--sidebar-bg)' }}>NEXUS Copilot</strong>
            {meta.reasoning_mode && (
              <StatusBadge
                status={meta.reasoning_mode === 'GEMINI' ? 'SUPPORTED' : 'DEMO'}
                label={meta.reasoning_mode === 'GEMINI' ? 'GEMINI AI' : meta.reasoning_mode}
              />
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button className="btn btn-ghost btn-sm" onClick={handleCopy} title="Copy response" type="button">
              {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
            </button>
            {isLastAssistant && onRegenerate && (
              <button className="btn btn-ghost btn-sm" onClick={onRegenerate} title="Regenerate response" type="button">
                <RefreshCw size={13} />
              </button>
            )}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => handleRate('helpful')}
              title="Helpful"
              type="button"
              style={{ color: rating === 'helpful' ? 'var(--success)' : undefined }}
            >
              <ThumbsUp size={13} />
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => handleRate('not_helpful')}
              title="Not helpful"
              type="button"
              style={{ color: rating === 'not_helpful' ? 'var(--danger)' : undefined }}
            >
              <ThumbsDown size={13} />
            </button>
          </div>
        </div>

        <SimpleMarkdown text={msg.message} />

        {refs.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="section-label">Supporting &amp; Referenced Evidence ({refs.length})</div>
            <div className="copilot-citation-grid">
              {refs.map((c) => (
                <EvidenceCitationCard key={c.evidence_id} citation={c} onNavigate={onNavigateEvidence} />
              ))}
            </div>
          </div>
        )}

        {hypotheses.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="section-label">Hypotheses Comparison ({hypotheses.length})</div>
            <div className="two-col-even" style={{ marginBottom: 0 }}>
              {hypotheses.slice(0, 2).map((h, i) => (
                <HypothesisCard key={h.hypothesis_id} hypothesis={h} isLeading={i === 0} />
              ))}
            </div>
          </div>
        )}

        {timelineSummary.length > 0 && (
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
            <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={12} /> Timeline Summary (UTC)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
              {timelineSummary.map((t) => (
                <div key={t.event_id}>
                  <span className="mono" style={{ color: 'var(--primary)' }}>
                    {t.timestamp ? new Date(t.timestamp).toISOString().slice(11, 19) : 'MISSING'}
                  </span>{' '}
                  · <strong>{t.source}</strong>: {t.description}
                </div>
              ))}
            </div>
          </div>
        )}

        <AgentActivityPanel agents={agentsUsed} />

        {confidence?.explanation && (
          <div style={{ marginTop: 8, fontSize: 11.5, color: 'var(--text-secondary)' }}>
            <strong>Confidence note:</strong> {confidence.explanation}
          </div>
        )}

        {followUps.length > 0 && onFollowUp && (
          <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {followUps.map((q, idx) => (
              <button
                key={idx}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ fontSize: 11.5 }}
                onClick={() => onFollowUp(q)}
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
        {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
      </span>
    </div>
  );
}
