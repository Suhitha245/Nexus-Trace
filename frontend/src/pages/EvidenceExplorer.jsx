
import React, { useMemo, useState } from "react";
import {
  Search,
  Filter,
  FileText,
  Database,
  Network,
  Image,
  File,
  ShieldCheck,
  Clock,
  HardDrive,
  Eye,
  X,
  Download,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

const evidenceRecords = [
  {
    id: "EVD-001",
    name: "server_access.log",
    type: "Log File",
    source: "PostgreSQL Server",
    size: "2.4 MB",
    collected: "21 Dec 2026, 09:18:32",
    hash: "a81f9c...d42e",
    status: "Pending Verification",
    description:
      "Sample server access log associated with the database connection incident.",
  },
  {
    id: "EVD-002",
    name: "database_error.log",
    type: "Log File",
    source: "Database Service",
    size: "1.8 MB",
    collected: "21 Dec 2026, 09:20:15",
    hash: "b72e4a...c931",
    status: "Pending Verification",
    description:
      "Sample database error log containing connection-related diagnostic entries.",
  },
  {
    id: "EVD-003",
    name: "network_capture.pcap",
    type: "Network Capture",
    source: "Network Gateway",
    size: "14.6 MB",
    collected: "21 Dec 2026, 09:22:40",
    hash: "c93d8b...a612",
    status: "Pending Verification",
    description:
      "Sample network capture for examining communication between services.",
  },
  {
    id: "EVD-004",
    name: "system_snapshot.png",
    type: "Image",
    source: "Monitoring System",
    size: "860 KB",
    collected: "21 Dec 2026, 09:25:10",
    hash: "d41a7c...e820",
    status: "Pending Verification",
    description:
      "Sample monitoring snapshot showing system resource information.",
  },
  {
    id: "EVD-005",
    name: "application_trace.log",
    type: "Log File",
    source: "Order Service",
    size: "3.2 MB",
    collected: "21 Dec 2026, 09:31:05",
    hash: "e52b9d...f314",
    status: "Pending Verification",
    description:
      "Sample application trace for investigating request and service behaviour.",
  },
  {
    id: "EVD-006",
    name: "incident_report.pdf",
    type: "Document",
    source: "Investigation Workspace",
    size: "1.1 MB",
    collected: "21 Dec 2026, 09:40:45",
    hash: "f63c2e...b705",
    status: "Pending Verification",
    description:
      "Sample incident report prepared for the investigation workspace.",
  },
];

const categories = [
  "All Evidence",
  "Log File",
  "Network Capture",
  "Image",
  "Document",
];

function getEvidenceIcon(type) {
  if (type === "Log File") return FileText;
  if (type === "Network Capture") return Network;
  if (type === "Image") return Image;
  if (type === "Document") return File;
  return FileText;
}

function EvidenceExplorer() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] =
    useState("All Evidence");
  const [selectedEvidence, setSelectedEvidence] = useState(null);

  const filteredEvidence = useMemo(() => {
    return evidenceRecords.filter((item) => {
      const query = searchTerm.toLowerCase();

      const matchesSearch =
        item.id.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query);

      const matchesCategory =
        activeCategory === "All Evidence" ||
        item.type === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, activeCategory]);

  const exportCSV = () => {
    const headers = [
      "Evidence ID",
      "File Name",
      "Type",
      "Source",
      "Size",
      "Collected",
      "Hash (Demo)",
      "Status",
    ];

    const rows = filteredEvidence.map((item) => [
      item.id,
      item.name,
      item.type,
      item.source,
      item.size,
      item.collected,
      item.hash,
      item.status,
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nexus-trace-evidence-demo.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearchTerm("");
    setActiveCategory("All Evidence");
  };

  return (
    <div className="evidence-page">
      <div className="evidence-header">
        <div>
          <div className="evidence-eyebrow">
            <Database size={15} />
            DIGITAL FORENSICS
          </div>

          <h1>Evidence Explorer</h1>

          <p>
            Search, inspect, and manage digital evidence
            collected during forensic investigations.
          </p>
        </div>

        <div className="evidence-demo-label">
          <span></span>
          DEMO DATA
        </div>
      </div>

      <div className="evidence-stats">
        <div className="evidence-stat-card">
          <div className="evidence-stat-icon blue">
            <Database size={21} />
          </div>
          <div>
            <strong>06</strong>
            <span>Total Evidence</span>
          </div>
        </div>

        <div className="evidence-stat-card">
          <div className="evidence-stat-icon purple">
            <FileText size={21} />
          </div>
          <div>
            <strong>03</strong>
            <span>Log Files</span>
          </div>
        </div>

        <div className="evidence-stat-card">
          <div className="evidence-stat-icon orange">
            <HardDrive size={21} />
          </div>
          <div>
            <strong>24 MB</strong>
            <span>Sample Data Size</span>
          </div>
        </div>

        <div className="evidence-stat-card">
          <div className="evidence-stat-icon green">
            <ShieldCheck size={21} />
          </div>
          <div>
            <strong>Pending</strong>
            <span>Integrity Checks</span>
          </div>
        </div>
      </div>

      <div className="evidence-toolbar">
        <div className="evidence-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by evidence ID, filename, or source..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              title="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          className="evidence-export-btn"
          type="button"
          onClick={exportCSV}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div className="evidence-filter-row">
        <div className="evidence-filter-title">
          <Filter size={16} />
          Filter by type
        </div>

        <div className="evidence-category-list">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className={
                activeCategory === category ? "active" : ""
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <button
          className="evidence-reset-btn"
          type="button"
          onClick={resetFilters}
        >
          <RefreshCw size={14} />
          Reset
        </button>
      </div>

      <div className="evidence-table-card">
        <div className="evidence-table-heading">
          <div>
            <h3>Evidence Records</h3>
            <p>
              Showing {filteredEvidence.length} of{" "}
              {evidenceRecords.length} sample records
            </p>
          </div>

          <span className="evidence-record-count">
            {filteredEvidence.length} Records
          </span>
        </div>

        <div className="evidence-table-wrapper">
          <table className="evidence-table">
            <thead>
              <tr>
                <th>Evidence ID</th>
                <th>File Name</th>
                <th>Type</th>
                <th>Source</th>
                <th>Size</th>
                <th>Integrity Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredEvidence.map((item) => {
                const Icon = getEvidenceIcon(item.type);

                return (
                  <tr key={item.id}>
                    <td>
                      <strong className="evidence-id">
                        {item.id}
                      </strong>
                    </td>

                    <td>
                      <div className="evidence-file-cell">
                        <div className="evidence-file-icon">
                          <Icon size={18} />
                        </div>
                        <strong>{item.name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="evidence-type-tag">
                        {item.type}
                      </span>
                    </td>

                    <td>{item.source}</td>

                    <td>{item.size}</td>

                    <td>
                      <span className="evidence-status-pending">
                        <AlertCircle size={14} />
                        Pending
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="evidence-view-btn"
                        onClick={() => setSelectedEvidence(item)}
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredEvidence.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="evidence-empty">
                      <Search size={28} />
                      <strong>No evidence found</strong>
                      <span>
                        Try changing your search or filter.
                      </span>
                      <button
                        type="button"
                        onClick={resetFilters}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="evidence-info-banner">
        <ShieldCheck size={19} />
        <div>
          <strong>Evidence integrity information</strong>
          <p>
            Hash values displayed in this demonstration are
            placeholders. SHA-256 integrity verification has not
            been performed.
          </p>
        </div>
      </div>

      {selectedEvidence && (
        <div
          className="evidence-modal-overlay"
          onClick={() => setSelectedEvidence(null)}
        >
          <div
            className="evidence-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="evidence-modal-header">
              <div>
                <span>FORENSIC EVIDENCE DETAILS</span>
                <h2>{selectedEvidence.name}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEvidence(null)}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="evidence-modal-body">
              <div className="evidence-modal-field">
                <span>Evidence ID</span>
                <strong>{selectedEvidence.id}</strong>
              </div>

              <div className="evidence-modal-field">
                <span>File Type</span>
                <strong>{selectedEvidence.type}</strong>
              </div>

              <div className="evidence-modal-field">
                <span>Source</span>
                <strong>{selectedEvidence.source}</strong>
              </div>

              <div className="evidence-modal-field">
                <span>File Size</span>
                <strong>{selectedEvidence.size}</strong>
              </div>

              <div className="evidence-modal-field">
                <span>Collection Time</span>
                <strong>
                  <Clock size={14} />
                  {selectedEvidence.collected}
                </strong>
              </div>

              <div className="evidence-modal-field">
                <span>SHA-256 Hash (Placeholder)</span>
                <strong className="evidence-hash">
                  {selectedEvidence.hash}
                </strong>
              </div>

              <div className="evidence-modal-description">
                <span>Description</span>
                <p>{selectedEvidence.description}</p>
              </div>

              <div className="evidence-modal-warning">
                <AlertCircle size={17} />
                This is sample evidence metadata. No original
                evidence file or verified hash is attached.
              </div>
            </div>

            <div className="evidence-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedEvidence(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EvidenceExplorer;
