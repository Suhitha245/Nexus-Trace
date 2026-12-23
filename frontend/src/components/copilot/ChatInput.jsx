import React, { useRef, useState } from 'react';
import { Send, Paperclip, Mic, MicOff, Square, X } from 'lucide-react';

export default function ChatInput({ onSend, onStop, loading = false }) {
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [listening, setListening] = useState(false);
  const fileRef = useRef(null);
  const recognitionRef = useRef(null);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    onSend(trimmed, attachment);
    setText('');
    setAttachment(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) setAttachment(file);
    e.target.value = '';
  };

  const toggleVoice = () => {
    if (!SpeechRecognition) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript) setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="copilot-input-bar">
      {attachment && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-info">
            Attached: {attachment.name}
            <button
              type="button"
              onClick={() => setAttachment(null)}
              aria-label="Remove attachment"
              style={{ background: 'transparent', border: 'none', padding: 0, display: 'inline-flex' }}
            >
              <X size={12} />
            </button>
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            Treated strictly as untrusted data (.log, .txt, .json, .csv)
          </span>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <input
          ref={fileRef}
          type="file"
          accept=".log,.txt,.json,.csv"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <button
          type="button"
          className="icon-btn"
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          title="Attach evidence log (.log, .txt, .json, .csv)"
          aria-label="Attach evidence file"
        >
          <Paperclip size={16} />
        </button>

        {SpeechRecognition && (
          <button
            type="button"
            className="icon-btn"
            onClick={toggleVoice}
            disabled={loading}
            title={listening ? 'Stop voice input' : 'Voice input'}
            aria-label="Voice input"
            style={listening ? { borderColor: 'var(--danger)', color: 'var(--danger)' } : undefined}
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}

        <textarea
          className="copilot-textarea"
          rows={1}
          placeholder="Ask NEXUS Copilot about this incident, evidence integrity, timeline, or hypotheses... (Enter to send, Shift+Enter for newline)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />

        {loading ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onStop}
            style={{ height: 42, color: 'var(--danger)', borderColor: 'var(--danger-border)' }}
          >
            <Square size={14} /> Stop
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!text.trim()}
            style={{ height: 42 }}
          >
            <Send size={15} /> Send
          </button>
        )}
      </div>
    </div>
  );
}
