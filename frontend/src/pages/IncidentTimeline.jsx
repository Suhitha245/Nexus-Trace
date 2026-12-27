
import React, { useState } from "react";
import {
  Clock,
  AlertTriangle,
  Database,
  Activity,
  ShieldCheck,
  Search,
  Server,
  FileText,
  ChevronDown,
  ChevronUp,
  Filter,
  GitBranch,
} from "lucide-react";

const events = [
  {
    id: "EVT-001",
    time: "09:15:22",
    date: "21 DEC 2026",
    title: "Database latency threshold exceeded",
    description:
      "PostgreSQL response latency reached 842 ms, exceeding the configured monitoring threshold.",
    source: "PostgreSQL Database",
    severity: "Critical",
    type: "Incident",
    icon: AlertTriangle,
    details: "Incident INC-001 was automatically created for investigation.",
  },
  {
    id: "EVT-002",
    time: "09:18:04",
    date: "21 DEC 2026",
    title: "Database error log collected",
    description:
      "Database error records were added to the digital evidence repository.",
    source: "Database Service",
    severity: "High",
    type: "Evidence",
    icon: Database,
    details: "Evidence record EVD-002 was created. Integrity verification is pending.",
  },
  {
    id: "EVT-003",
    time: "09:22:17",
    date: "21 DEC 2026",
    title: "Network traffic capture acquired",
    description:
      "A network traffic capture was collected for further correlation.",
    source: "Network Gateway",
    severity: "Medium",
    type: "Evidence",
    icon: GitBranch,
    details: "Evidence record EVD-003 was created in the repository.",
  },
  {
    id: "EVT-004",
    time: "09:25:31",
    date: "21 DEC 2026",
    title: "Monitoring snapshot recorded",
    description:
      "A system monitoring snapshot was recorded during the incident.",
    source: "Monitoring System",
    severity: "Low",
    type: "Evidence",
    icon: FileText,
    details: "Evidence record EVD-004 was created.",
  },
  {
    id: "EVT-005",
    time: "09:31:08",
    date: "21 DEC 2026",
    title: "Application trace collected",
    description:
      "Order Service application traces were collected for investigation.",
    source: "Order Service",
    severity: "Medium",
    type: "Evidence",
    icon: Server,
    details: "Evidence record EVD-005 was created.",
  },
  {
    id: "EVT-006",
    time: "09:40:45",
    date: "21 DEC 2026",
    title: "Investigation documentation created",
    description:
      "A preliminary incident report was added to the investigation workspace.",
    source: "Investigation Workspace",
    severity: "Low",
    type: "Investigation",
    icon: ShieldCheck,
    details: "Evidence record EVD-006 was created. The investigation remains in progress.",
  },
];

export default function IncidentTimeline() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState("EVT-001");

  const filteredEvents = events.filter((event) => {
    const matchesFilter = filter === "All" || event.type === filter;
    const query = search.toLowerCase();

    const matchesSearch =
      event.title.toLowerCase().includes(query) ||
      event.source.toLowerCase().includes(query) ||
      event.id.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const severityClass = (severity) =>
    severity.toLowerCase().replace(" ", "-");

  return (
    <div className="timeline-page">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <span className="timeline-eyebrow">
            WORKSPACE / INCIDENT ANALYSIS
          </span>
          <h1>Incident Timeline</h1>
          <p>
            Chronological reconstruction of events associated with
            incident INC-001.
          </p>
        </div>

        <span className="demo-badge">
          <span className="status-dot" />
          DEMO ENVIRONMENT
        </span>
      </div>

      {/* SUMMARY */}

      <div className="timeline-stats">
        <div className="timeline-stat">
          <div className="timeline-stat-icon blue">
            <Clock size={20} />
          </div>
          <div>
            <span>Total Events</span>
            <h2>06</h2>
          </div>
        </div>

        <div className="timeline-stat">
          <div className="timeline-stat-icon red">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span>Critical Events</span>
            <h2>01</h2>
          </div>
        </div>

        <div className="timeline-stat">
          <div className="timeline-stat-icon purple">
            <Database size={20} />
          </div>
          <div>
            <span>Evidence Events</span>
            <h2>04</h2>
          </div>
        </div>

        <div className="timeline-stat">
          <div className="timeline-stat-icon green">
            <Activity size={20} />
          </div>
          <div>
            <span>Incident Status</span>
            <h2 className="timeline-status-text">Active</h2>
          </div>
        </div>
      </div>

      {/* INCIDENT INFORMATION */}

      <section className="timeline-incident-card">
        <div className="timeline-incident-icon">
          <AlertTriangle size={22} />
        </div>

        <div className="timeline-incident-info">
          <span>INCIDENT INC-001</span>
          <h2>Database Connection Pool Saturation</h2>
          <p>
            A database performance anomaly detected in the PostgreSQL
            infrastructure component.
          </p>
        </div>

        <div className="timeline-incident-priority">
          <span>SEVERITY</span>
          <strong>HIGH</strong>
        </div>
      </section>

      {/* FILTERS */}

      <section className="timeline-container">
        <div className="timeline-section-header">
          <div>
            <h2>Event Reconstruction</h2>
            <p>Events arranged in chronological order</p>
          </div>

          <span className="timeline-count">
            {filteredEvents.length} EVENTS
          </span>
        </div>

        <div className="timeline-toolbar">
          <div className="timeline-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search events, source or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="timeline-filter">
            <Filter size={15} />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Events</option>
              <option value="Incident">Incidents</option>
              <option value="Evidence">Evidence</option>
              <option value="Investigation">Investigation</option>
            </select>
          </div>
        </div>

        {/* EVENT TIMELINE */}

        <div className="timeline-event-list">
          {filteredEvents.length === 0 ? (
            <div className="timeline-empty">
              No matching events found.
            </div>
          ) : (
            filteredEvents.map((event, index) => {
              const Icon = event.icon;
              const isExpanded = expanded === event.id;

              return (
                <div className="timeline-event" key={event.id}>
                  <div className="timeline-event-time">
                    <strong>{event.time}</strong>
                    <span>{event.date}</span>
                  </div>

                  <div className="timeline-event-track">
                    <div
                      className={`timeline-event-marker ${severityClass(
                        event.severity
                      )}`}
                    >
                      <Icon size={17} />
                    </div>

                    {index !== filteredEvents.length - 1 && (
                      <div className="timeline-event-line" />
                    )}
                  </div>

                  <div className="timeline-event-card">
                    <button
                      className="timeline-event-toggle"
                      onClick={() =>
                        setExpanded(isExpanded ? null : event.id)
                      }
                    >
                      <div className="timeline-event-main">
                        <div>
                          <span className="timeline-event-id">
                            {event.id}
                          </span>
                          <h3>{event.title}</h3>
                          <p>{event.description}</p>
                        </div>

                        <div className="timeline-event-badges">
                          <span
                            className={`timeline-severity ${severityClass(
                              event.severity
                            )}`}
                          >
                            {event.severity}
                          </span>

                          {isExpanded ? (
                            <ChevronUp size={17} />
                          ) : (
                            <ChevronDown size={17} />
                          )}
                        </div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="timeline-event-details">
                        <div>
                          <span>Event Source</span>
                          <strong>{event.source}</strong>
                        </div>

                        <div>
                          <span>Event Category</span>
                          <strong>{event.type}</strong>
                        </div>

                        <div>
                          <span>Event Details</span>
                          <strong>{event.details}</strong>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <div className="timeline-footer">
        <ShieldCheck size={15} />
        Timeline records shown are demonstration data, not verified live system events.
      </div>
    </div>
  );
}
