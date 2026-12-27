
import React, { useState } from "react";
import {
  BrainCircuit,
  Search,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Clock,
  FileText,
  Network,
  ChevronDown,
  ChevronUp,
  Send,
  Bot,
  CheckCircle2,
  CircleDot,
  Lightbulb,
  MessageSquare,
} from "lucide-react";

const agents = [
  {
    name: "Sentinel Agent",
    role: "Incident Detection",
    status: "Completed",
    description: "Identifies unusual infrastructure behaviour.",
  },
  {
    name: "Evidence Collector",
    role: "Evidence Collection",
    status: "Completed",
    description: "Organizes sample evidence records.",
  },
  {
    name: "Integrity Agent",
    role: "Integrity Analysis",
    status: "Pending",
    description: "Performs evidence integrity checks when connected.",
  },
  {
    name: "Timeline Agent",
    role: "Event Correlation",
    status: "Completed",
    description: "Organizes sample events chronologically.",
  },
  {
    name: "Relationship Agent",
    role: "Relationship Analysis",
    status: "Completed",
    description: "Maps illustrative evidence relationships.",
  },
  {
    name: "Hypothesis Agent",
    role: "Hypothesis Generation",
    status: "In Progress",
    description: "Presents possible explanations for investigation.",
  },
  {
    name: "Challenger Agent",
    role: "Hypothesis Review",
    status: "Pending",
    description: "Reviews assumptions and alternative explanations.",
  },
  {
    name: "Forensic Verdict",
    role: "Final Assessment",
    status: "Pending",
    description: "Requires verified findings before a conclusion.",
  },
];

const findings = [
  {
    id: "FND-001",
    title: "Database connection pool saturation",
    category: "Infrastructure",
    confidence: "Needs validation",
    description:
      "The incident scenario indicates possible exhaustion of available database connections.",
  },
  {
    id: "FND-002",
    title: "Application request delays",
    category: "Application",
    confidence: "Needs validation",
    description:
      "Order Service and API Gateway response delays should be examined against application traces.",
  },
  {
    id: "FND-003",
    title: "Cross-service dependency",
    category: "Relationship",
    confidence: "Needs validation",
    description:
      "Database and application service dependencies may help explain the reported incident.",
  },
];

function InvestigationRoom() {
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [activeTab, setActiveTab] = useState("Findings");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Welcome to the investigation workspace. Review the sample findings and agent activity for incident INC-001. No live AI analysis is connected in this demonstration.",
    },
  ]);

  const submitQuestion = (event) => {
    event.preventDefault();

    const trimmed = question.trim();

    if (!trimmed) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: trimmed,
      },
      {
        role: "assistant",
        text:
          "This demonstration workspace does not have a live AI analysis service connected. Review the sample findings, evidence records, and timeline before drawing a conclusion.",
      },
    ]);

    setQuestion("");
  };

  const tabs = ["Findings", "Hypotheses", "Agent Activity"];

  return (
    <div className="investigation-page">
      <div className="investigation-header">
        <div>
          <div className="investigation-eyebrow">
            <BrainCircuit size={15} />
            INTELLIGENT FORENSIC WORKSPACE
          </div>

          <h1>Investigation Room</h1>

          <p>
            Review incident findings, investigate possible causes,
            and monitor forensic agent activity.
          </p>
        </div>

        <div className="investigation-demo-label">
          <span></span>
          DEMO WORKSPACE
        </div>
      </div>

      <div className="investigation-incident">
        <div className="investigation-incident-icon">
          <AlertTriangle size={23} />
        </div>

        <div className="investigation-incident-info">
          <span>ACTIVE INVESTIGATION</span>
          <h2>INC-001 — Database Connection Pool Saturation</h2>
          <p>
            Infrastructure incident · 21 December 2026 ·
            Status: Under Investigation
          </p>
        </div>

        <div className="investigation-priority">
          HIGH PRIORITY
        </div>
      </div>

      <div className="investigation-stats">
        <div className="investigation-stat">
          <div className="investigation-stat-icon blue">
            <BrainCircuit size={20} />
          </div>
          <div>
            <strong>08</strong>
            <span>Configured Agents</span>
          </div>
        </div>

        <div className="investigation-stat">
          <div className="investigation-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <strong>04</strong>
            <span>Sample Activities Completed</span>
          </div>
        </div>

        <div className="investigation-stat">
          <div className="investigation-stat-icon purple">
            <Lightbulb size={20} />
          </div>
          <div>
            <strong>03</strong>
            <span>Sample Findings</span>
          </div>
        </div>

        <div className="investigation-stat">
          <div className="investigation-stat-icon orange">
            <Clock size={20} />
          </div>
          <div>
            <strong>Pending</strong>
            <span>Final Assessment</span>
          </div>
        </div>
      </div>

      <div className="investigation-main-grid">
        <section className="investigation-panel">
          <div className="investigation-panel-heading">
            <div>
              <h3>Investigation Analysis</h3>
              <p>Review the available investigation information.</p>
            </div>
            <Sparkles size={20} />
          </div>

          <div className="investigation-tabs">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab}
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Findings" && (
            <div className="investigation-findings">
              {findings.map((finding) => (
                <div className="investigation-finding" key={finding.id}>
                  <div className="finding-top">
                    <span>{finding.id}</span>
                    <span className="finding-category">
                      {finding.category}
                    </span>
                  </div>

                  <h4>{finding.title}</h4>
                  <p>{finding.description}</p>

                  <div className="finding-confidence">
                    <AlertTriangle size={14} />
                    {finding.confidence}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "Hypotheses" && (
            <div className="investigation-hypotheses">
              <div className="hypothesis-card">
                <div className="hypothesis-icon">
                  <Lightbulb size={20} />
                </div>
                <div>
                  <h4>Possible connection pool exhaustion</h4>
                  <p>
                    Investigate connection limits, query duration,
                    and connection release behaviour.
                  </p>
                  <span>Requires log and metric validation</span>
                </div>
              </div>

              <div className="hypothesis-card">
                <div className="hypothesis-icon">
                  <Activity size={20} />
                </div>
                <div>
                  <h4>Possible request traffic spike</h4>
                  <p>
                    Compare incoming request volume with database
                    connection usage during the incident.
                  </p>
                  <span>Requires traffic analysis</span>
                </div>
              </div>

              <div className="hypothesis-card">
                <div className="hypothesis-icon">
                  <Network size={20} />
                </div>
                <div>
                  <h4>Possible downstream service delay</h4>
                  <p>
                    Examine whether slow database responses
                    affected dependent application services.
                  </p>
                  <span>Requires service trace correlation</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "Agent Activity" && (
            <div className="investigation-agent-list">
              {agents.map((agent) => (
                <div className="investigation-agent-row" key={agent.name}>
                  <div className="agent-row-icon">
                    <Bot size={18} />
                  </div>

                  <div className="agent-row-info">
                    <strong>{agent.name}</strong>
                    <span>{agent.role}</span>
                  </div>

                  <span
                    className={`agent-status agent-status-${agent.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {agent.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="investigation-panel">
          <div className="investigation-panel-heading">
            <div>
              <h3>Forensic Agents</h3>
              <p>Eight configured investigation roles.</p>
            </div>
            <Bot size={21} />
          </div>

          <div className="investigation-agent-cards">
            {agents.map((agent, index) => (
              <div className="investigation-agent-card" key={agent.name}>
                <button
                  type="button"
                  className="agent-card-toggle"
                  onClick={() =>
                    setExpandedAgent(
                      expandedAgent === index ? null : index
                    )
                  }
                >
                  <div className="agent-card-avatar">
                    <Bot size={19} />
                  </div>

                  <div className="agent-card-content">
                    <strong>{agent.name}</strong>
                    <span>{agent.role}</span>
                  </div>

                  {expandedAgent === index ? (
                    <ChevronUp size={17} />
                  ) : (
                    <ChevronDown size={17} />
                  )}
                </button>

                <div className="agent-card-status-row">
                  <span
                    className={`agent-status agent-status-${agent.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {agent.status}
                  </span>
                </div>

                {expandedAgent === index && (
                  <p className="agent-card-description">
                    {agent.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="investigation-chat-panel">
        <div className="investigation-chat-heading">
          <div className="investigation-chat-icon">
            <MessageSquare size={20} />
          </div>

          <div>
            <h3>Investigation Assistant</h3>
            <p>Demo conversation interface</p>
          </div>

          <span className="chat-demo-status">NOT CONNECTED</span>
        </div>

        <div className="investigation-chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`investigation-message ${
                message.role === "user" ? "user-message" : "ai-message"
              }`}
            >
              <div className="message-avatar">
                {message.role === "user" ? (
                  <CircleDot size={17} />
                ) : (
                  <Bot size={17} />
                )}
              </div>

              <div className="message-content">
                <strong>
                  {message.role === "user" ? "You" : "Investigation Assistant"}
                </strong>
                <p>{message.text}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          className="investigation-chat-form"
          onSubmit={submitQuestion}
        >
          <input
            type="text"
            placeholder="Ask a question about this investigation..."
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />

          <button type="submit" disabled={!question.trim()}>
            <Send size={17} />
            Send
          </button>
        </form>
      </section>

      <div className="investigation-disclaimer">
        <ShieldCheck size={18} />
        <p>
          <strong>Forensic assessment notice:</strong> Findings and
          hypotheses are illustrative. They are not verified conclusions
          or outputs from a connected AI service.
        </p>
      </div>
    </div>
  );
}

export default InvestigationRoom;
