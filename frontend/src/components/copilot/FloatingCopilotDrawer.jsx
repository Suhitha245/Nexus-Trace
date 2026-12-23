import React, { useState } from 'react';
import { MessageCircle, X, Maximize2 } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import ChatWindow from './ChatWindow';
import ChatInput from './ChatInput';
import { useApp } from '../../context/AppContext';
import { sendCopilotMessage, fetchCopilotSuggestions } from '../../services/copilotService';

export default function FloatingCopilotDrawer() {
  const location = useLocation();
  const navigate = useNavigate();
  const { backendConnected, selectedIncidentId, addToast } = useApp();
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [abortCtrl, setAbortCtrl] = useState(null);

  if (location.pathname.startsWith('/copilot')) return null;

  const handleOpen = async () => {
    setOpen(true);
    if (backendConnected && suggestions.length === 0) {
      fetchCopilotSuggestions(selectedIncidentId)
        .then((res) => setSuggestions(res.suggestions || []))
        .catch(() => {});
    }
  };

  const handleSend = async (text) => {
    const userMsg = {
      id: `local-u-${Date.now()}`,
      sender: 'user',
      message: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    if (!backendConnected) {
      setMessages((prev) => [
        ...prev,
        {
          id: `local-a-${Date.now()}`,
          sender: 'assistant',
          message:
            '*(DEMO PREVIEW — Backend offline)* Start the FastAPI backend to query live evidence, SHA-256 verification status, and LangGraph investigation results.',
          metadata: { reasoning_mode: 'DEMO_OFFLINE' },
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }

    const ctrl = new AbortController();
    setAbortCtrl(ctrl);
    setLoading(true);
    try {
      const res = await sendCopilotMessage(
        {
          conversation_id: conversationId,
          incident_id: selectedIncidentId,
          message: text,
        },
        ctrl.signal
      );
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          sender: 'assistant',
          message: res.answer,
          metadata: {
            evidence_references: res.evidence_references,
            hypotheses: res.hypotheses,
            timeline_summary: res.timeline_summary,
            agents_used: res.agents_used,
            reasoning_mode: res.reasoning_mode,
            confidence: res.confidence,
            follow_up_questions: res.follow_up_questions,
          },
          created_at: res.created_at,
        },
      ]);
    } catch (err) {
      if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
        addToast(err.message || 'Copilot request failed.', 'error');
      }
    } finally {
      setLoading(false);
      setAbortCtrl(null);
    }
  };

  return (
    <>
      {!open && (
        <button
          className="floating-copilot-btn no-print"
          onClick={handleOpen}
          type="button"
          aria-label="Open AI Copilot"
        >
          <MessageCircle size={17} />
          AI Copilot
        </button>
      )}

      {open && (
        <div
          className="card no-print"
          style={{
            position: 'fixed',
            right: 22,
            bottom: 22,
            width: 'min(430px, calc(100vw - 24px))',
            height: 'min(600px, calc(100vh - 96px))',
            zIndex: 55,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'var(--shadow-drawer)',
          }}
        >
          <div className="card-header" style={{ padding: '11px 14px', background: 'var(--sidebar-bg)', color: '#fff' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>NEXUS Copilot</div>
              <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                Context: {selectedIncidentId || 'General'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-ghost btn-sm"
                style={{ color: '#cbd5e1' }}
                onClick={() => {
                  setOpen(false);
                  navigate('/copilot');
                }}
                title="Open full Copilot workspace"
                type="button"
              >
                <Maximize2 size={14} />
              </button>
              <button
                className="btn btn-ghost btn-sm"
                style={{ color: '#cbd5e1' }}
                onClick={() => setOpen(false)}
                aria-label="Close Copilot"
                type="button"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <ChatWindow
            messages={messages}
            suggestions={suggestions.slice(0, 4)}
            loading={loading}
            onSelectSuggestion={handleSend}
            onNavigateEvidence={() => setOpen(false)}
          />
          <ChatInput
            onSend={(txt) => handleSend(txt)}
            onStop={() => abortCtrl?.abort()}
            loading={loading}
          />
        </div>
      )}
    </>
  );
}
