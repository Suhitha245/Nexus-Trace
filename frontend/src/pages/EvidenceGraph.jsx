import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RotateCcw, Info, ExternalLink } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { fetchGraph, fetchIncidents } from '../services/incidentService';
import { PREVIEW_GRAPH, PREVIEW_INCIDENTS } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';

const NODE_COLORS = {
  Incident: { border: '#dc2626', bg: '#fef2f2', text: '#dc2626' },
  Service: { border: '#2563eb', bg: '#eff6ff', text: '#1d4ed8' },
  Evidence: { border: '#16a34a', bg: '#f0fdf4', text: '#15803d' },
  Event: { border: '#d97706', bg: '#fffbeb', text: '#b45309' },
  Hypothesis: { border: '#7c3aed', bg: '#f5f3ff', text: '#6d28d9' },
};

function ForensicNode({ data, selected }) {
  const palette = NODE_COLORS[data.node_type] || NODE_COLORS.Service;
  return (
    <div
      className="graph-node"
      style={{
        borderColor: selected ? '#172438' : palette.border,
        background: data.dimmed ? '#f8fafc' : palette.bg,
        opacity: data.dimmed ? 0.35 : 1,
        boxShadow: selected ? '0 0 0 3px rgba(37, 99, 235, 0.25)' : undefined,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: palette.border }} />
      <div className="graph-node-type" style={{ color: palette.text }}>
        {data.node_type}
      </div>
      <div className="graph-node-label">{data.label}</div>
      <Handle type="source" position={Position.Bottom} style={{ background: palette.border }} />
    </div>
  );
}

const nodeTypes = { forensic: ForensicNode };

function buildFlowData(rawGraph) {
  const rawNodes = rawGraph?.nodes || [];
  const rawEdges = rawGraph?.edges || [];

  const nodes = rawNodes.map((n, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const pos = n.position || { x: 80 + col * 240, y: 40 + row * 150 };
    const nodeType = n.type || n.node_type || n.data?.node_type || 'Service';
    return {
      id: n.id || n.node_id,
      type: 'forensic',
      position: pos,
      data: {
        ...(n.data || {}),
        id: n.id || n.node_id,
        label: n.label || n.data?.label || n.id,
        node_type: nodeType,
      },
    };
  });

  const edges = rawEdges.map((e, idx) => {
    const rel = e.relationship_type || e.label || 'ASSOCIATED_WITH';
    const isContra = rel === 'CONTRADICTS';
    const isSupport = rel === 'SUPPORTS';
    const stroke = isContra ? '#dc2626' : isSupport ? '#16a34a' : '#64748b';
    return {
      id: e.id || `edge-${idx}`,
      source: e.source || e.source_node_id,
      target: e.target || e.target_node_id,
      label: rel,
      animated: false,
      style: {
        stroke,
        strokeWidth: 1.6,
        strokeDasharray: rel === 'ASSOCIATED_WITH' || rel === 'OCCURRED_BEFORE' ? '5 4' : undefined,
      },
      labelStyle: { fontSize: 10, fill: '#334155', fontWeight: 600 },
      labelBgStyle: { fill: '#ffffff', fillOpacity: 0.92 },
      markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 16, height: 16 },
      data: { relationship_type: rel, ...(e.metadata || {}) },
    };
  });

  return { nodes, edges };
}

export default function EvidenceGraph() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedIncidentId, setSelectedIncidentId } = useApp();

  const [incidents, setIncidents] = useState(PREVIEW_INCIDENTS);
  const [incidentId, setIncidentId] = useState(searchParams.get('incident') || selectedIncidentId || 'INC-001');
  const [rawGraph, setRawGraph] = useState(PREVIEW_GRAPH);
  const [usingPreview, setUsingPreview] = useState(false);

  const [typeFilter, setTypeFilter] = useState('ALL');
  const [edgeFilter, setEdgeFilter] = useState('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState(searchParams.get('node') || null);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    fetchIncidents()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.items || [];
        if (list.length) setIncidents(list);
      })
      .catch(() => setIncidents(PREVIEW_INCIDENTS));
  }, []);

  const loadGraph = useCallback(async () => {
    try {
      const data = await fetchGraph(incidentId);
      setRawGraph(data);
      setUsingPreview(false);
    } catch {
      setRawGraph(PREVIEW_GRAPH);
      setUsingPreview(true);
    }
  }, [incidentId]);

  useEffect(() => {
    setSelectedIncidentId(incidentId);
    loadGraph();
  }, [incidentId, loadGraph, setSelectedIncidentId]);

  const applyLayoutAndFilters = useCallback(() => {
    const built = buildFlowData(rawGraph);
    const filteredEdges = built.edges.filter(
      (e) => edgeFilter === 'ALL' || e.data.relationship_type === edgeFilter
    );
    const filteredNodes = built.nodes.filter(
      (n) => typeFilter === 'ALL' || n.data.node_type === typeFilter
    );
    const validIds = new Set(filteredNodes.map((n) => n.id));
    const visibleEdges = filteredEdges.filter((e) => validIds.has(e.source) && validIds.has(e.target));

    const connectedIds = new Set();
    if (selectedNodeId) {
      connectedIds.add(selectedNodeId);
      visibleEdges.forEach((e) => {
        if (e.source === selectedNodeId) connectedIds.add(e.target);
        if (e.target === selectedNodeId) connectedIds.add(e.source);
      });
    }

    setNodes(
      filteredNodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          dimmed: Boolean(selectedNodeId && !connectedIds.has(n.id)),
        },
      }))
    );
    setEdges(
      visibleEdges.map((e) => ({
        ...e,
        style: {
          ...e.style,
          opacity:
            selectedNodeId && e.source !== selectedNodeId && e.target !== selectedNodeId ? 0.18 : 1,
        },
      }))
    );
  }, [rawGraph, typeFilter, edgeFilter, selectedNodeId, setNodes, setEdges]);

  useEffect(() => {
    applyLayoutAndFilters();
  }, [applyLayoutAndFilters]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const connectedEdges = useMemo(
    () =>
      selectedNodeId
        ? edges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId)
        : [],
    [edges, selectedNodeId]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Relationship Graph</h2>
          <p className="page-description">
            Explore relationships between incidents, infrastructure services, evidence and AI-generated hypotheses.
          </p>
        </div>
        <div className="header-actions">
          <StatusBadge status={usingPreview ? 'DEMO' : 'INFO'} label={usingPreview ? 'DEMO PREVIEW' : 'NETWORKX GRAPH'} />
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSelectedNodeId(null);
              applyLayoutAndFilters();
            }}
          >
            <RotateCcw size={14} /> Reset Layout
          </button>
        </div>
      </div>

      <div className="notice-banner">
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Non-Causal Graph Notice:</strong>{' '}
          {rawGraph?.non_causal_notice ||
            'Dashed edges indicate association or temporal ordering only and must not be interpreted as proof of causation.'}
        </span>
      </div>

      <div className="filter-bar">
        <select
          className="select"
          value={incidentId}
          onChange={(e) => setIncidentId(e.target.value)}
          aria-label="Select incident"
        >
          {incidents.map((inc) => (
            <option key={inc.incident_id} value={inc.incident_id}>
              {inc.incident_id} — {inc.title}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by node type"
        >
          <option value="ALL">All Node Types</option>
          {Object.keys(NODE_COLORS).map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="select"
          value={edgeFilter}
          onChange={(e) => setEdgeFilter(e.target.value)}
          aria-label="Filter by relationship type"
        >
          <option value="ALL">All Edge Types</option>
          <option value="ASSOCIATED_WITH">ASSOCIATED_WITH</option>
          <option value="GENERATED_BY">GENERATED_BY</option>
          <option value="DEPENDS_ON">DEPENDS_ON</option>
          <option value="OCCURRED_BEFORE">OCCURRED_BEFORE</option>
          <option value="SUPPORTS">SUPPORTS</option>
          <option value="CONTRADICTS">CONTRADICTS</option>
        </select>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
          {Object.entries(NODE_COLORS).map(([type, color]) => (
            <span
              key={type}
              className="badge"
              style={{ background: color.bg, borderColor: color.border, color: color.text }}
            >
              {type}
            </span>
          ))}
        </div>
      </div>

      <div className="graph-layout">
        <div className="graph-canvas-card">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
          >
            <Background color="#e2e8f0" gap={20} />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="card-header">
            <h3 className="card-title">Node Inspector</h3>
          </div>
          <div className="card-body" style={{ overflowY: 'auto', flex: 1 }}>
            {!selectedNode ? (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Click any node on the canvas to highlight connected relationships and inspect metadata.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                    <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                      {selectedNode.id}
                    </span>
                    <span className="badge badge-info">{selectedNode.data.node_type}</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{selectedNode.data.label}</div>
                </div>

                <div className="hash-box" style={{ whiteSpace: 'pre-wrap' }}>
                  {JSON.stringify(selectedNode.data, null, 2)}
                </div>

                <div>
                  <div className="section-label">Connected Relationships ({connectedEdges.length})</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {connectedEdges.map((e) => (
                      <div key={e.id} className="hash-box" style={{ padding: '7px 10px', fontSize: 11.5 }}>
                        <strong>{e.source}</strong> → <em>{e.data.relationship_type}</em> → <strong>{e.target}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedNode.data.node_type === 'Evidence' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/evidence?selected=${selectedNode.id}`)}
                  >
                    <ExternalLink size={14} /> Open in Evidence Explorer
                  </button>
                )}
                {selectedNode.data.node_type === 'Incident' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/investigation/${selectedNode.id}`)}
                  >
                    <ExternalLink size={14} /> Open Investigation Room
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
