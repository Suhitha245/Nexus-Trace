/**
 * Client-side structural preview data ONLY shown when the FastAPI backend
 * is not running yet (e.g., Phase 2 UI review).
 *
 * Integrity Guarantee:
 * - NO fake SHA-256 hashes or VERIFIED statuses are fabricated here.
 * - NO fake AI hypotheses, challenger outputs, or verdicts are fabricated here.
 * - All agents honestly display "Awaiting backend".
 */

export const AGENT_DEFINITIONS = [
  {
    step: 1,
    agent_name: 'Sentinel Agent',
    agent_role: 'Detects unusual latency, errors, and resource saturation',
    execution_status: 'Awaiting backend',
  },
  {
    step: 2,
    agent_name: 'Evidence Collector Agent',
    agent_role: 'Gathers read-only logs, metrics, snapshots, and provenance',
    execution_status: 'Awaiting backend',
  },
  {
    step: 3,
    agent_name: 'Integrity Agent',
    agent_role: 'Verifies SHA-256 digests over exact stored evidence bytes',
    execution_status: 'Awaiting backend',
  },
  {
    step: 4,
    agent_name: 'Timeline Agent',
    agent_role: 'Normalizes timestamps to UTC and flags gaps or clock skew',
    execution_status: 'Awaiting backend',
  },
  {
    step: 5,
    agent_name: 'Relationship Agent',
    agent_role: 'Maps incident, service, and evidence relationships in NetworkX',
    execution_status: 'Awaiting backend',
  },
  {
    step: 6,
    agent_name: 'Hypothesis Agent',
    agent_role: 'Generates up to 4 competing evidence-grounded hypotheses',
    execution_status: 'Awaiting backend',
  },
  {
    step: 7,
    agent_name: 'Challenger Agent',
    agent_role: 'Independently challenges the leading hypothesis with gaps',
    execution_status: 'Awaiting backend',
  },
  {
    step: 8,
    agent_name: 'Forensic Verdict Agent',
    agent_role: 'Produces explainable SUPPORTED / PARTIALLY_SUPPORTED / INCONCLUSIVE verdict',
    execution_status: 'Awaiting backend',
  },
];

export const PREVIEW_SERVICES = [
  {
    service_name: 'API Gateway',
    service_type: 'Gateway',
    current_status: 'Warning',
    response_time: 842,
    is_demo: true,
  },
  {
    service_name: 'Order Service',
    service_type: 'Microservice',
    current_status: 'Warning',
    response_time: 615,
    is_demo: true,
  },
  {
    service_name: 'Payment Service',
    service_type: 'Microservice',
    current_status: 'Critical',
    response_time: 2340,
    is_demo: true,
  },
  {
    service_name: 'Inventory Service',
    service_type: 'Microservice',
    current_status: 'Healthy',
    response_time: 118,
    is_demo: true,
  },
  {
    service_name: 'PostgreSQL',
    service_type: 'Database',
    current_status: 'Critical',
    response_time: 1890,
    is_demo: true,
  },
];

export const PREVIEW_INCIDENTS = [
  {
    incident_id: 'INC-001',
    title: 'Database Connection Pool Saturation',
    description:
      'Database connection exhaustion detected. Six simulated evidence records are available for forensic investigation.',
    severity: 'HIGH',
    status: 'DETECTED',
    detected_at: '2026-12-22T13:12:00Z',
    evidence_count: 6,
    is_demo: true,
  },
];

export const PREVIEW_EVIDENCE = [
  {
    evidence_id: 'EVD-001',
    incident_id: 'INC-001',
    title: 'Database Connection Logs',
    source: 'PostgreSQL',
    evidence_type: 'log',
    event_timestamp: '2026-12-22T13:08:12Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:05Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: {
      mode: 'DEMO_PREVIEW',
      note: 'Start the FastAPI backend (Phase 3+) to collect bytes and compute genuine SHA-256 digests.',
    },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored forensic evidence bytes.',
  },
  {
    evidence_id: 'EVD-002',
    incident_id: 'INC-001',
    title: 'Connection Pool Metrics',
    source: 'Database Monitor',
    evidence_type: 'metric',
    event_timestamp: '2026-12-22T13:09:00Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:06Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: { mode: 'DEMO_PREVIEW' },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored pool saturation metrics.',
  },
  {
    evidence_id: 'EVD-003',
    incident_id: 'INC-001',
    title: 'API Gateway Logs',
    source: 'API Gateway',
    evidence_type: 'log',
    event_timestamp: '2026-12-22T13:10:18Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:07Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: { mode: 'DEMO_PREVIEW' },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored API Gateway logs.',
  },
  {
    evidence_id: 'EVD-004',
    incident_id: 'INC-001',
    title: 'Order Service Logs',
    source: 'Order Service',
    evidence_type: 'log',
    event_timestamp: '2026-12-22T13:10:42Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:08Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: { mode: 'DEMO_PREVIEW' },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored Order Service logs.',
  },
  {
    evidence_id: 'EVD-005',
    incident_id: 'INC-001',
    title: 'Payment Service Metrics',
    source: 'Payment Service',
    evidence_type: 'metric',
    event_timestamp: '2026-12-22T13:11:15Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:09Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: { mode: 'DEMO_PREVIEW' },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored Payment Service metrics.',
  },
  {
    evidence_id: 'EVD-006',
    incident_id: 'INC-001',
    title: 'Database Health Snapshot',
    source: 'PostgreSQL',
    evidence_type: 'snapshot',
    event_timestamp: '2026-12-22T13:12:00Z',
    original_timezone: 'UTC',
    collected_at: '2026-12-22T13:13:10Z',
    sha256_hash: null,
    integrity_status: 'PENDING',
    collector_id: 'pending-backend-collector',
    is_demo: true,
    provenance_metadata: { mode: 'DEMO_PREVIEW' },
    content_preview:
      'Preview placeholder — connect FastAPI backend to inspect stored PostgreSQL health snapshot.',
  },
];

export const PREVIEW_TIMELINE = PREVIEW_EVIDENCE.map((ev, idx) => ({
  event_id: `EVT-00${idx + 1}`,
  incident_id: ev.incident_id,
  evidence_id: ev.evidence_id,
  source: ev.source,
  event_category: ev.evidence_type,
  description: `${ev.title} recorded (DEMO preview — awaiting backend timeline engine).`,
  timestamp: ev.event_timestamp,
  timestamp_metadata: {
    original_timezone: ev.original_timezone,
    quality: 'DEMO_PREVIEW',
    is_demo: true,
  },
}));

export const PREVIEW_GRAPH = {
  non_causal_notice:
    'Edges represent structural associations, dependencies, and temporal order only — not confirmed causation.',
  nodes: [
    { id: 'INC-001', type: 'Incident', label: 'INC-001: DB Pool Saturation', position: { x: 340, y: 20 }, data: { node_type: 'Incident', description: 'Active HIGH severity incident (DEMO preview).' } },
    { id: 'SVC-PG', type: 'Service', label: 'PostgreSQL', position: { x: 100, y: 170 }, data: { node_type: 'Service', status: 'Critical' } },
    { id: 'SVC-PAY', type: 'Service', label: 'Payment Service', position: { x: 340, y: 170 }, data: { node_type: 'Service', status: 'Critical' } },
    { id: 'SVC-ORD', type: 'Service', label: 'Order Service', position: { x: 580, y: 170 }, data: { node_type: 'Service', status: 'Warning' } },
    { id: 'SVC-GW', type: 'Service', label: 'API Gateway', position: { x: 580, y: 310 }, data: { node_type: 'Service', status: 'Warning' } },
    { id: 'EVD-001', type: 'Evidence', label: 'EVD-001: DB Logs', position: { x: 40, y: 330 }, data: { node_type: 'Evidence', source: 'PostgreSQL' } },
    { id: 'EVD-002', type: 'Evidence', label: 'EVD-002: Pool Metrics', position: { x: 210, y: 330 }, data: { node_type: 'Evidence', source: 'Database Monitor' } },
    { id: 'EVD-005', type: 'Evidence', label: 'EVD-005: Payment Metrics', position: { x: 390, y: 330 }, data: { node_type: 'Evidence', source: 'Payment Service' } },
  ],
  edges: [
    { id: 'e1', source: 'INC-001', target: 'SVC-PG', label: 'ASSOCIATED_WITH', relationship_type: 'ASSOCIATED_WITH' },
    { id: 'e2', source: 'INC-001', target: 'SVC-PAY', label: 'ASSOCIATED_WITH', relationship_type: 'ASSOCIATED_WITH' },
    { id: 'e3', source: 'SVC-PAY', target: 'SVC-PG', label: 'DEPENDS_ON', relationship_type: 'DEPENDS_ON' },
    { id: 'e4', source: 'SVC-ORD', target: 'SVC-PAY', label: 'DEPENDS_ON', relationship_type: 'DEPENDS_ON' },
    { id: 'e5', source: 'SVC-GW', target: 'SVC-ORD', label: 'DEPENDS_ON', relationship_type: 'DEPENDS_ON' },
    { id: 'e6', source: 'EVD-001', target: 'SVC-PG', label: 'GENERATED_BY', relationship_type: 'GENERATED_BY' },
    { id: 'e7', source: 'EVD-002', target: 'SVC-PG', label: 'GENERATED_BY', relationship_type: 'GENERATED_BY' },
    { id: 'e8', source: 'EVD-005', target: 'SVC-PAY', label: 'GENERATED_BY', relationship_type: 'GENERATED_BY' },
  ],
};

export const PREVIEW_DASHBOARD = {
  environment_mode: 'DEMO ENVIRONMENT',
  backend_connected: false,
  counts: {
    monitored_services: 5,
    active_incidents: 1,
    evidence_collected: 6,
    ai_agent_roles: 8,
  },
  integrity_summary: {
    total: 6,
    verified: 0,
    pending: 6,
    mismatched: 0,
    error: 0,
  },
  services: PREVIEW_SERVICES,
  active_incidents: PREVIEW_INCIDENTS,
  agents: AGENT_DEFINITIONS,
};
