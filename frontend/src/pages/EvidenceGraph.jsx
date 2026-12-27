
import React, { useState } from "react";
import {
  Network,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Database,
  FileText,
  Server,
  AlertTriangle,
  ShieldCheck,
  Activity,
  Info,
} from "lucide-react";

const graphNodes = [
  {
    id: "INC-001",
    label: "INC-001",
    subtitle: "Database Pool Saturation",
    type: "incident",
    icon: AlertTriangle,
    x: 50,
    y: 12,
  },
  {
    id: "EVD-001",
    label: "EVD-001",
    subtitle: "server_access.log",
    type: "evidence",
    icon: FileText,
    x: 18,
    y: 39,
  },
  {
    id: "EVD-002",
    label: "EVD-002",
    subtitle: "database_error.log",
    type: "evidence",
    icon: FileText,
    x: 39,
    y: 39,
  },
  {
    id: "EVD-003",
    label: "EVD-003",
    subtitle: "network_capture.pcap",
    type: "evidence",
    icon: FileText,
    x: 61,
    y: 39,
  },
  {
    id: "EVD-004",
    label: "EVD-004",
    subtitle: "system_snapshot.png",
    type: "evidence",
    icon: FileText,
    x: 82,
    y: 39,
  },
  {
    id: "DB",
    label: "PostgreSQL",
    subtitle: "Database Service",
    type: "service",
    icon: Database,
    x: 30,
    y: 75,
  },
  {
    id: "API",
    label: "API Gateway",
    subtitle: "Infrastructure Service",
    type: "service",
    icon: Server,
    x: 70,
    y: 75,
  },
];

const graphEdges = [
  ["INC-001", "EVD-001"],
  ["INC-001", "EVD-002"],
  ["INC-001", "EVD-003"],
  ["INC-001", "EVD-004"],
  ["EVD-001", "DB"],
  ["EVD-002", "DB"],
  ["EVD-003", "API"],
  ["EVD-004", "API"],
];

function EvidenceGraph() {
  const [selectedNode, setSelectedNode] = useState("INC-001");
  const [searchTerm, setSearchTerm] = useState("");
  const [zoom, setZoom] = useState(1);

  const selected = graphNodes.find(
    (node) => node.id === selectedNode
  );

  const filteredNodes = graphNodes.filter((node) => {
    const query = searchTerm.toLowerCase();

    return (
      node.label.toLowerCase().includes(query) ||
      node.subtitle.toLowerCase().includes(query)
    );
  });

  const visibleIds = new Set(filteredNodes.map((node) => node.id));

  const visibleEdges = graphEdges.filter(
    ([from, to]) => visibleIds.has(from) && visibleIds.has(to)
  );

  const getNode = (id) =>
    graphNodes.find((node) => node.id === id);

  const resetGraph = () => {
    setSelectedNode("INC-001");
    setSearchTerm("");
    setZoom(1);
  };

  return (
    <div className="graph-page">
      <div className="graph-header">
        <div>
          <div className="graph-eyebrow">
            <Network size={15} />
            FORENSIC INTELLIGENCE
          </div>

          <h1>Relationship Graph</h1>

          <p>
            Explore connections between incidents, evidence
            records, and infrastructure services.
          </p>
        </div>

        <div className="graph-demo-label">
          <span></span>
          DEMO DATA
        </div>
      </div>

      <div className="graph-summary">
        <div className="graph-summary-card">
          <Network size={20} />
          <div>
            <strong>{filteredNodes.length}</strong>
            <span>Graph Nodes</span>
          </div>
        </div>

        <div className="graph-summary-card">
          <Activity size={20} />
          <div>
            <strong>{visibleEdges.length}</strong>
            <span>Connections</span>
          </div>
        </div>

        <div className="graph-summary-card">
          <FileText size={20} />
          <div>
            <strong>4</strong>
            <span>Evidence Records</span>
          </div>
        </div>

        <div className="graph-summary-card">
          <Server size={20} />
          <div>
            <strong>2</strong>
            <span>Services</span>
          </div>
        </div>
      </div>

      <div className="graph-workspace">
        <div className="graph-toolbar">
          <div className="graph-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />
          </div>

          <div className="graph-controls">
            <button
              type="button"
              title="Zoom out"
              onClick={() =>
                setZoom((value) => Math.max(0.7, value - 0.1))
              }
            >
              <ZoomOut size={17} />
            </button>

            <span>{Math.round(zoom * 100)}%</span>

            <button
              type="button"
              title="Zoom in"
              onClick={() =>
                setZoom((value) => Math.min(1.5, value + 0.1))
              }
            >
              <ZoomIn size={17} />
            </button>

            <button
              type="button"
              title="Reset graph"
              onClick={resetGraph}
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </div>

        <div className="graph-content">
          <div className="graph-canvas">
            <div
              className="graph-canvas-inner"
              style={{
                transform: `scale(${zoom})`,
              }}
            >
              <svg
                className="graph-lines"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {visibleEdges.map(([from, to]) => {
                  const start = getNode(from);
                  const end = getNode(to);

                  if (!start || !end) return null;

                  return (
                    <line
                      key={`${from}-${to}`}
                      x1={start.x}
                      y1={start.y + 7}
                      x2={end.x}
                      y2={end.y}
                      stroke="#9aaac0"
                      strokeWidth="0.35"
                      strokeDasharray="1.2 0.8"
                    />
                  );
                })}
              </svg>

              {filteredNodes.map((node) => {
                const Icon = node.icon;

                return (
                  <button
                    type="button"
                    key={node.id}
                    className={`graph-node graph-node-${node.type} ${
                      selectedNode === node.id
                        ? "graph-node-selected"
                        : ""
                    }`}
                    style={{
                      left: `${node.x}%`,
                      top: `${node.y}%`,
                    }}
                    onClick={() => setSelectedNode(node.id)}
                  >
                    <Icon size={18} />

                    <strong>{node.label}</strong>

                    <span>{node.subtitle}</span>
                  </button>
                );
              })}
            </div>

            {filteredNodes.length === 0 && (
              <div className="graph-empty">
                <Search size={28} />
                <strong>No matching nodes found</strong>
                <span>Try another search term.</span>
              </div>
            )}
          </div>

          <aside className="graph-details">
            <div className="graph-details-heading">
              <div>
                <span>NODE DETAILS</span>
                <h3>Selected Entity</h3>
              </div>
              <Info size={19} />
            </div>

            {selected && visibleIds.has(selected.id) ? (
              <>
                <div className={`graph-detail-icon graph-detail-${selected.type}`}>
                  {React.createElement(selected.icon, {
                    size: 25,
                  })}
                </div>

                <h2>{selected.label}</h2>
                <p className="graph-detail-subtitle">
                  {selected.subtitle}
                </p>

                <div className="graph-detail-field">
                  <span>Node ID</span>
                  <strong>{selected.id}</strong>
                </div>

                <div className="graph-detail-field">
                  <span>Node Type</span>
                  <strong className="graph-type">
                    {selected.type}
                  </strong>
                </div>

                <div className="graph-detail-field">
                  <span>Connections</span>
                  <strong>
                    {
                      graphEdges.filter(
                        ([from, to]) =>
                          from === selected.id ||
                          to === selected.id
                      ).length
                    }
                  </strong>
                </div>

                <div className="graph-detail-note">
                  <Info size={15} />
                  <span>
                    This relationship is illustrative demo data.
                    It is not a verified forensic finding.
                  </span>
                </div>
              </>
            ) : (
              <div className="graph-select-prompt">
                <Network size={28} />
                <p>Select a visible node to view its details.</p>
              </div>
            )}
          </aside>
        </div>

        <div className="graph-legend">
          <span>
            <i className="legend-dot legend-incident"></i>
            Incident
          </span>

          <span>
            <i className="legend-dot legend-evidence"></i>
            Evidence
          </span>

          <span>
            <i className="legend-dot legend-service"></i>
            Infrastructure
          </span>
        </div>
      </div>

      <div className="graph-notice">
        <ShieldCheck size={18} />
        <p>
          <strong>Integrity notice:</strong> Relationships shown
          here are sample connections for the NEXUS-TRACE interface.
          Actual relationships require backend analysis and evidence
          verification.
        </p>
      </div>
    </div>
  );
}

export default EvidenceGraph;
