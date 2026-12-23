import React, { useState } from 'react';
import { Plus, Search, Pencil, Trash2, Check, X, MessageSquare } from 'lucide-react';

export default function ChatSidebar({
  conversations = [],
  activeId,
  onSelect,
  onNewChat,
  onRename,
  onDeleteRequest,
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filtered = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.title?.toLowerCase().includes(q) ||
      (c.incident_id && c.incident_id.toLowerCase().includes(q))
    );
  });

  const startEdit = (e, conv) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitEdit = (e, id) => {
    e.stopPropagation();
    if (draftTitle.trim()) onRename(id, draftTitle.trim());
    setEditingId(null);
  };

  return (
    <div className="copilot-panel">
      <div className="card-header" style={{ padding: '12px 14px' }}>
        <span style={{ fontWeight: 600, fontSize: 13.5 }}>Conversations</span>
        <button className="btn btn-primary btn-sm" onClick={onNewChat} type="button">
          <Plus size={14} /> New Chat
        </button>
      </div>

      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
        <div className="input-wrap" style={{ minWidth: 0 }}>
          <Search size={14} className="input-icon" />
          <input
            className="input with-icon"
            style={{ height: 32, fontSize: 12.5 }}
            placeholder="Search history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            <MessageSquare size={22} color="var(--text-muted)" style={{ marginBottom: 6 }} />
            <div>No conversations yet.</div>
          </div>
        ) : (
          filtered.map((conv) => {
            const isActive = conv.id === activeId;
            const isEditing = editingId === conv.id;
            return (
              <div
                key={conv.id}
                className={`copilot-history-item ${isActive ? 'active' : ''}`}
                onClick={() => !isEditing && onSelect(conv.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && !isEditing && onSelect(conv.id)}
              >
                {isEditing ? (
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <input
                      className="input"
                      style={{ height: 28, fontSize: 12 }}
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(e, conv.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                    />
                    <button className="btn btn-ghost btn-sm" onClick={(e) => commitEdit(e, conv.id)} aria-label="Save title">
                      <Check size={13} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)} aria-label="Cancel rename">
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: 12.5,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {conv.title}
                      </span>
                      <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: 3 }}
                          onClick={(e) => startEdit(e, conv)}
                          aria-label="Rename conversation"
                          title="Rename"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: 3, color: 'var(--danger)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteRequest(conv);
                          }}
                          aria-label="Delete conversation"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                      <span className="mono">{conv.incident_id || 'General'}</span>
                      <span>{conv.updated_at ? new Date(conv.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
