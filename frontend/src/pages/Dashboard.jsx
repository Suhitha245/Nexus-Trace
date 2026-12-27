
import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Server,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  BrainCircuit,
  FileSearch,
  GitBranch,
  Lightbulb,
  Scale,
  SearchCheck,
  ArrowRight,
  Cpu,
  Zap,
} from "lucide-react";

const services = [
  {
    name: "PostgreSQL Database",
    type: "Database",
    latency: "842 ms",
    status: "Warning",
    icon: Database,
  },
  {
    name: "API Gateway",
    type: "Infrastructure",
    latency: "42 ms",
    status: "Healthy",
    icon: Server,
  },
  {
    name: "Order Service",
    type: "Application",
    latency: "68 ms",
    status: "Healthy",
    icon: Activity,
  },
  {
    name: "Payment Service",
    type: "Application",
    latency: "75 ms",
    status: "Healthy",
    icon: Zap,
  },
];

const agents = [
  { name: "Sentinel Agent", role: "Threat Detection", icon: ShieldCheck, status: "Active" },
  { name: "Evidence Collector", role: "Evidence Acquisition", icon: FileSearch, status: "Active" },
  { name: "Integrity Agent", role: "Hash Verification", icon: CheckCircle2, status: "Active" },
  { name: "Timeline Agent", role: "Event Correlation", icon: Clock, status: "Active" },
  { name: "Relationship Agent", role: "Entity Mapping", icon: GitBranch, status: "Active" },
  { name: "Hypothesis Agent", role: "Root Cause Analysis", icon: Lightbulb, status: "Active" },
  { name: "Challenger Agent", role: "Finding Validation", icon: Scale, status: "Standby" },
  { name: "Forensic Verdict", role: "Investigation Summary", icon: SearchCheck, status: "Standby" },
];

export default function Dashboard() {
  const navigate = useNavigate();

  return (
    <div className="dashboard-page">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <div className="dashboard-eyebrow">
            NEXUS-TRACE / SYSTEM OVERVIEW
          </div>
          <h1>Good evening, Investigator.</h1>
          <p>
            Monitor infrastructure health, active incidents and autonomous
            forensic investigations.
          </p>
        </div>

        <span className="demo-badge">
          <span className="status-dot" />
          DEMO ENVIRONMENT
        </span>
      </div>

      {/* METRICS */}

      <div className="dashboard-metrics">

        <div className="metric-card">
          <div className="metric-top">
            <span>Monitored Services</span>
            <div className="metric-icon blue">
              <Server size={19} />
            </div>
          </div>
          <h2>04</h2>
          <p className="metric-subtitle">Infrastructure components</p>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span>Active Incidents</span>
            <div className="metric-icon red">
              <AlertTriangle size={19} />
            </div>
          </div>
          <h2>01</h2>
          <p className="metric-subtitle">Requires investigation</p>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span>Healthy Services</span>
            <div className="metric-icon green">
              <CheckCircle2 size={19} />
            </div>
          </div>
          <h2>03</h2>
          <p className="metric-subtitle">Operating normally</p>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span>Warning Services</span>
            <div className="metric-icon orange">
              <Activity size={19} />
            </div>
          </div>
          <h2>01</h2>
          <p className="metric-subtitle">Elevated response latency</p>
        </div>

      </div>

      {/* INFRASTRUCTURE */}

      <section className="overview-section">
        <div className="section-heading">
          <div>
            <h2>Infrastructure Monitoring</h2>
            <p>Current health status of monitored services</p>
          </div>
          <span className="section-tag">
            <Activity size={14} /> LIVE MONITORING DEMO
          </span>
        </div>

        <div className="dashboard-service-list">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div className="dashboard-service-row" key={service.name}>
                <div className="dashboard-service-name">
                  <div className="service-icon">
                    <Icon size={19} />
                  </div>
                  <div>
                    <strong>{service.name}</strong>
                    <span>{service.type}</span>
                  </div>
                </div>

                <div className="service-latency">
                  <span>Latency</span>
                  <strong>{service.latency}</strong>
                </div>

                <span className={`service-status ${service.status.toLowerCase()}`}>
                  <span className="status-dot" />
                  {service.status}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* INCIDENT */}

      <section className="active-incident">
        <div className="incident-top">
          <div className="incident-symbol">
            <AlertTriangle size={22} />
          </div>
          <div>
            <span className="incident-id">INCIDENT INC-001</span>
            <h2>Database Connection Pool Saturation</h2>
            <p>
              PostgreSQL response latency has exceeded the configured
              monitoring threshold.
            </p>
          </div>
          <span className="incident-severity">HIGH PRIORITY</span>
        </div>

        <div className="incident-bottom">
          <div>
            <span>Impacted component</span>
            <strong>PostgreSQL Database</strong>
          </div>
          <div>
            <span>Current latency</span>
            <strong>842 ms</strong>
          </div>
          <div>
            <span>Investigation status</span>
            <strong>In Progress</strong>
          </div>

          <button
            className="investigate-button"
            onClick={() => navigate("/investigation")}
          >
            Investigate <ArrowUpRight size={16} />
          </button>
        </div>
      </section>

      {/* AI PIPELINE */}

      <section className="overview-section">
        <div className="section-heading">
          <div>
            <h2>Autonomous Investigation Pipeline</h2>
            <p>Multi-agent forensic analysis workflow</p>
          </div>
          <span className="section-tag">
            <BrainCircuit size={14} /> 08 AI AGENTS
          </span>
        </div>

        <div className="dashboard-agent-grid">
          {agents.map((agent, index) => {
            const Icon = agent.icon;

            return (
              <div className="dashboard-agent-card" key={agent.name}>
                <div className="dashboard-agent-top">
                  <div className="dashboard-agent-icon">
                    <Icon size={19} />
                  </div>
                  <span className={`agent-status ${agent.status.toLowerCase()}`}>
                    {agent.status}
                  </span>
                </div>

                <span className="agent-number">
                  AGENT 0{index + 1}
                </span>
                <h3>{agent.name}</h3>
                <p>{agent.role}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* EVIDENCE INTEGRITY */}

      <section className="dashboard-integrity">
        <div className="integrity-left">
          <div className="integrity-icon">
            <ShieldCheck size={24} />
          </div>
          <div>
            <span className="integrity-label">EVIDENCE INTEGRITY MONITORING</span>
            <h2>Digital Evidence Repository</h2>
            <p>
              Review collected evidence, metadata and SHA-256 integrity
              verification records.
            </p>
          </div>
        </div>

        <div className="integrity-right">
          <div>
            <span>Total evidence records</span>
            <strong>06</strong>
          </div>
          <button
            className="investigate-button"
            onClick={() => navigate("/evidence")}
          >
            Explore Evidence <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <div className="dashboard-footer">
        <span>NEXUS-TRACE DIGITAL FORENSICS PLATFORM</span>
        <span>VERSION 1.0.0 · DEMO ENVIRONMENT</span>
      </div>

    </div>
  );
}
