import React from 'react';

const STATUS_MAP = {
  // Service health
  Healthy: 'badge-success',
  Warning: 'badge-warning',
  Critical: 'badge-danger',
  Unknown: 'badge-neutral',

  // Severity
  LOW: 'badge-info',
  MEDIUM: 'badge-warning',
  HIGH: 'badge-danger',
  CRITICAL: 'badge-danger',

  // Integrity
  VERIFIED: 'badge-success',
  PENDING: 'badge-warning',
  MISMATCH: 'badge-danger',
  ERROR: 'badge-danger',

  // Agent / investigation statuses
  Completed: 'badge-success',
  COMPLETED: 'badge-success',
  Running: 'badge-info',
  RUNNING: 'badge-info',
  Waiting: 'badge-neutral',
  WAITING: 'badge-neutral',
  Failed: 'badge-danger',
  FAILED: 'badge-danger',
  SKIPPED: 'badge-neutral',
  'Awaiting backend': 'badge-neutral',

  // Verdicts / challenger
  SUPPORTED: 'badge-success',
  PARTIALLY_SUPPORTED: 'badge-warning',
  CHALLENGED: 'badge-danger',
  INCONCLUSIVE: 'badge-neutral',

  // Incident statuses
  DETECTED: 'badge-danger',
  INVESTIGATING: 'badge-info',
  RESOLVED: 'badge-success',

  // Audit
  SUCCESS: 'badge-success',
  DENIED: 'badge-danger',
  FAILED_AUDIT: 'badge-danger',

  // Mode
  DEMO: 'badge-warning',
  'DEMO ENVIRONMENT': 'badge-warning',
  'LIVE MONITORING': 'badge-success',
};

export default function StatusBadge({ status, label, dot = false }) {
  const variant = STATUS_MAP[status] || 'badge-neutral';
  return (
    <span className={`badge ${variant}`}>
      {dot && <span className="badge-dot" />}
      {label || status || 'Unknown'}
    </span>
  );
}
