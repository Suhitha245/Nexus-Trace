import React, { useCallback, useEffect, useRef, useState } from 'react';
import ChatSidebar from '../components/copilot/ChatSidebar';
import ChatHeader from '../components/copilot/ChatHeader';
import ChatWindow from '../components/copilot/ChatWindow';
import ChatInput from '../components/copilot/ChatInput';
import InvestigationContext from '../components/copilot/InvestigationContext';
import { ConfirmDialog } from '../components/common/Feedback';
import {
  deleteConversation,
  fetchConversationDetail,
  fetchConversations,
  fetchCopilotSuggestions,
  sendCopilotAttachment,
  sendCopilotMessage,
  submitCopilotFeedback,
  updateConversation,
} from '../services/copilotService';
import { fetchIncidents } from '../services/incidentService';
import { fetchHypotheses, fetchVerdict } from '../services/investigationService';
import { PREVIEW_INCIDENTS } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';

const OFFLINE_SUGGESTIONS = [
  {
    id: 'investigate',
    title: 'Investigate an incident',
    description: 'Summarize symptoms, affected services & status',
    prompt: 'What happened in this incident and which services were affected?',
    category: 'Incident',
  },
  {
    id: 'evidence',
    title: 'Analyze suspicious evidence',
    description: 'Review integrity status & key records',
    prompt: 'Analyze the collected evidence and tell me which records are verified or incomplete.',
    category: 'Evidence',
  },
  {
    id: 'root_cause',
    title: 'Find the root cause',
    description: 'Compare hypotheses & supporting proof',
    prompt: 'Compare the leading root-cause hypotheses and tell me if the investigation is conclusive.',
    category: 'Root Cause',
  },
  {
    id: 'timeline',
    title: 'Reconstruct timeline',
    description: 'Order events & highlight timestamp gaps',
    prompt: 'Reconstruct the incident timeline and identify the first suspicious event or any gaps.',
    category: 'Timeline',
  },
];

export default function Copilot() {
  const {
    backendConnected,
    dashboard,
    selectedIncidentId,
    setSelectedIncidentId,
    addToast,
  } = useApp();

  const [incidents, setIncidents] = useState(PREVIEW_INCIDENTS);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || 'INC-001');
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [suggestions, setSuggestions] = useState(OFFLINE_SUGGESTIONS);
  const [hypotheses, setHypotheses] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [contextOpen, setContextOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastPrompt, setLastPrompt] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const abortRef = useRef(null);

  const loadSidebarAndContext = useCallback(async () => {
    if (!backendConnected) {
      setIncidents(PREVIEW_INCIDENTS);
      setSuggestions(OFFLINE_SUGGESTIONS);
      return;
    }

    const [incRes, convRes, sugRes] = await Promise.allSettled([
      fetchIncidents(),
      fetchConversations(),
      fetchCopilotSuggestions(incidentId),
    ]);

    if (incRes.status === 'fulfilled') {
      const list = Array.isArray(incRes.value) ? incRes.value : incRes.value.items || [];
      if (list.length) setIncidents(list);
    }
    if (convRes.status === 'fulfilled') {
      setConversations(convRes.value.items || []);
    }
    if (sugRes.status === 'fulfilled') {
      setSuggestions(sugRes.value.suggestions || OFFLINE_SUGGESTIONS);
    }
  }, [backendConnected, incidentId]);

  const loadIncidentContext = useCallback(async () => {
    if (!backendConnected || !incidentId) {
      setHypotheses([]);
      setVerdict(null);
      return;
    }
    const [hypRes, verRes] = await Promise.allSettled([
      fetchHypotheses(incidentId),
      fetchVerdict(incidentId),
    ]);
    if (hypRes.status === 'fulfilled') {
      setHypotheses(hypRes.value.items || []);
    }
    if (verRes.status === 'fulfilled') {
      setVerdict(verRes.value?.outcome ? verRes.value : null);
    }
  }, [backendConnected, incidentId]);

  useEffect(() => {
    loadSidebarAndContext();
  }, [loadSidebarAndContext]);

  useEffect(() => {
    if (incidentId) setSelectedIncidentId(incidentId);
    loadIncidentContext();
  }, [incidentId, setSelectedIncidentId, loadIncidentContext]);

  const handleSelectConversation = async (convId) => {
    setError(null);
    setActiveConvId(convId);
    if (!backendConnected) return;
    try {
      const detail = await fetchConversationDetail(convId);
      setMessages(detail.messages || []);
      if (detail.incident_id !== undefined) {
        setIncidentId(detail.incident_id || '');
      }
    } catch (err) {
      addToast(err.message || 'Unable to load conversation.', 'error');
    }
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setActiveConvId(null);
    setMessages([]);
    setError(null);
  };

  const handleRename = async (convId, newTitle) => {
    if (!backendConnected) return;
    try {
      await updateConversation(convId, { title: newTitle });
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, title: newTitle } : c))
      );
      addToast('Conversation renamed.', 'success');
    } catch (err) {
      addToast(err.message || 'Rename failed.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      addToast('Conversation deleted.', 'success');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleSend = async (text, attachment = null) => {
    setError(null);
    setLastPrompt({ text, attachment });

    const tempUser = {
      id: `local-u-${Date.now()}`,
      sender: 'user',
      message: text,
      metadata: attachment ? { attachment_filename: attachment.name } : {},
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUser]);

    if (!backendConnected) {
      setMessages((prev) => [
        ...prev,
        {
          id: `local-a-${Date.now()}`,
          sender: 'assistant',
          message:
            '### Demo Preview Mode (Backend Offline)\n' +
            'The FastAPI backend is not currently reachable, so this is a **simulated preview notice** — not an AI-generated conclusion.\n\n' +
            '- Start the backend (`uvicorn app.main:app --port 8000`) to query live stored evidence, SHA-256 verification status, UTC timeline events, and LangGraph hypotheses.',
          metadata: {
            reasoning_mode: 'DEMO_OFFLINE',
            confidence: {
              score: null,
              explanation: 'Simulated offline notice only.',
            },
          },
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);

    try {
      let res;
      if (attachment) {
        const fd = new FormData();
        fd.append('message', text);
        if (activeConvId) fd.append('conversation_id', activeConvId);
        if (incidentId) fd.append('incident_id', incidentId);
        fd.append('file', attachment);
        res = await sendCopilotAttachment(fd, ctrl.signal);
      } else {
        res = await sendCopilotMessage(
          {
            conversation_id: activeConvId,
            incident_id: incidentId || null,
            message: text,
            context: {
              include_evidence: true,
              include_timeline: true,
              include_hypotheses: true,
            },
          },
          ctrl.signal
        );
      }

      setActiveConvId(res.conversation_id);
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

      const convRes = await fetchConversations();
      setConversations(convRes.items || []);
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        addToast('Response generation stopped.', 'warning');
      } else {
        setError(err.message || 'Copilot request failed.');
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.sender === 'user');
    if (lastUser) handleSend(lastUser.message);
  };

  const handleFeedback = async (messageId, rating) => {
    if (!backendConnected || String(messageId).startsWith('local-')) return;
    try {
      await submitCopilotFeedback({ message_id: messageId, rating });
      addToast('Feedback recorded.', 'success');
    } catch {
      addToast('Unable to record feedback.', 'error');
    }
  };

  const handleExport = () => {
    if (!messages.length) return;
    const lines = [
      `# NEXUS Copilot Transcript`,
      `Incident: ${incidentId || 'General Conversation'}`,
      `Exported: ${new Date().toISOString()}`,
      '',
      ...messages.map((m) => `## ${m.sender.toUpperCase()} (${m.created_at})\n\n${m.message}\n`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-copilot-${incidentId || 'general'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Conversation exported as Markdown.', 'success');
  };

  const activeIncident = incidents.find((i) => i.incident_id === incidentId) || null;

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="page-heading">NEXUS Copilot</h2>
          <p className="page-description">
            AI-powered digital forensic investigation assistant.
          </p>
        </div>
      </div>

      <div className={`copilot-shell ${contextOpen ? '' : 'context-collapsed'}`}>
        <ChatSidebar
          conversations={conversations}
          activeId={activeConvId}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onRename={handleRename}
          onDeleteRequest={setDeleteTarget}
        />

        <div className="copilot-panel">
          <ChatHeader
            incidents={incidents}
            incidentId={incidentId}
            onChangeIncident={(id) => setIncidentId(id || '')}
            onClear={handleNewChat}
            onExport={handleExport}
            hasMessages={messages.length > 0}
            contextOpen={contextOpen}
            onToggleContext={() => setContextOpen((v) => !v)}
            backendConnected={backendConnected}
          />
          <ChatWindow
            messages={messages}
            suggestions={suggestions}
            loading={loading}
            error={error}
            onRetry={lastPrompt ? () => handleSend(lastPrompt.text, lastPrompt.attachment) : undefined}
            onSelectSuggestion={(prompt) => handleSend(prompt)}
            onRegenerate={handleRegenerate}
            onFeedback={handleFeedback}
          />
          <ChatInput
            onSend={handleSend}
            onStop={() => abortRef.current?.abort()}
            loading={loading}
          />
        </div>

        {contextOpen && (
          <InvestigationContext
            incident={activeIncident}
            services={dashboard?.services || []}
            hypotheses={hypotheses}
            verdict={verdict}
            agents={dashboard?.agents || []}
            evidenceCount={activeIncident?.evidence_count ?? dashboard?.counts?.evidence_collected ?? 0}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Conversation?"
        message={`Delete "${deleteTarget?.title}"? This removes the persisted chat transcript from the database.`}
        confirmLabel="Delete"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
