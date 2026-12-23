import React from 'react';
import { Download, Trash2, PanelRightClose, PanelRightOpen } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

export default function ChatHeader({
  incidents = [],
  incidentId,
  onChangeIncident,
  onClear,
  onExport,
  hasMessages,
  contextOpen,
  onToggleContext,
  backendConnected,
}) {
  return (
    <div className="card-header" style={{ padding: '12px 16px', flexWrap: 'wrap', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <select
          className="select"
          style={{ height: 32, fontSize: 12.5 }}
          value={incidentId || ''}
          onChange={(e) => onChangeIncident(e.target.value || null)}
          aria-label="Active incident context"
        >
          <option value="">General Conversation (No Incident)</option>
          {incidents.map((inc) => (
            <option key={inc.incident_id} value={inc.incident_id}>
              {inc.incident_id} — {inc.title}
            </option>
          ))}
        </select>
        <StatusBadge
          status={backendConnected ? 'INFO' : 'DEMO'}
          label={backendConnected ? 'BACKEND GROUNDED' : 'DEMO PREVIEW'}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={onExport}
          disabled={!hasMessages}
          type="button"
          title="Export conversation as Markdown"
        >
          <Download size={13} /> Export
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={onClear}
          disabled={!hasMessages}
          type="button"
          title="Clear current chat"
        >
          <Trash2 size={13} /> Clear
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={onToggleContext}
          type="button"
          title="Toggle Investigation Context"
        >
          {contextOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
        </button>
      </div>
    </div>
  );
}
