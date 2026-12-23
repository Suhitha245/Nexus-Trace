import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingState({ rows = 4, label = 'Loading data...' }) {
  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }} aria-busy="true">
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{label}</div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="skeleton"
          style={{ height: 34, width: i === rows - 1 ? '68%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="empty-state">
      <AlertCircle size={28} color="var(--danger)" />
      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Unable to load content</div>
      <div style={{ fontSize: 12.5, maxWidth: 420 }}>{message}</div>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry} style={{ marginTop: 6 }}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'No records found', description, action }) {
  return (
    <div className="empty-state">
      <Icon size={28} color="var(--text-muted)" />
      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
      {description && <div style={{ fontSize: 12.5, maxWidth: 420 }}>{description}</div>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
