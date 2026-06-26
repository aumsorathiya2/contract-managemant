"use client";

import React, { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { contractService } from "@/utils/appwrite";
import { Contract } from "@/utils/mockData";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  FileText,
  Download,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ContractDetail({ params }: PageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "clauses" | "risks" | "text"
  >("overview");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [searchText, setSearchText] = useState("");

  const fetchContract = async () => {
    setLoading(true);
    try {
      const data = await contractService.get(id);
      if (data) {
        setContract(data);
      } else {
        router.push("/contracts");
      }
    } catch (error) {
      console.error("Error fetching contract:", error);
      router.push("/contracts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContract();
  }, [id]);

  const handleDelete = async () => {
    if (!contract) return;
    if (
      confirm(
        `Are you sure you want to permanently delete the contract "${contract.name}"? This action cannot be undone.`,
      )
    ) {
      try {
        await contractService.delete(contract.id);
        window.dispatchEvent(new Event("contracts-database-updated"));
        router.push("/contracts");
      } catch (error) {
        alert("Failed to delete contract.");
      }
    }
  };

  const handleStatusChange = async (newStatus: Contract["status"]) => {
    if (!contract) return;
    setUpdatingStatus(true);
    try {
      const updated = await contractService.update(contract.id, {
        status: newStatus,
      });
      setContract(updated);
      window.dispatchEvent(new Event("contracts-database-updated"));
      setStatusMessage("Status updated successfully!");
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(error);
      alert("Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="page-body">
        <div className="processing-container" style={{ minHeight: "60vh" }}>
          <div className="scanner-ring"></div>
          <p>Extracting details for contract review...</p>
        </div>
      </div>
    );
  }

  if (!contract) return null;

  const downloadUrl = contract.fileId
    ? contractService.getFileUrl(contract.fileId)
    : "#";

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Helper to highlight matching text in full text viewer
  const getHighlightedText = (text: string, search: string) => {
    if (!search.trim()) return text;
    const parts = text.split(new RegExp(`(${search})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === search.toLowerCase() ? (
            <mark
              key={i}
              style={{
                backgroundColor: "rgba(245, 158, 11, 0.4)",
                color: "var(--text-primary)",
                padding: "0 2px",
                borderRadius: "2px",
              }}
            >
              {part}
            </mark>
          ) : (
            part
          ),
        )}
      </>
    );
  };

  return (
    <div className="page-body">
      {/* Back button */}
      <Link
        href="/contracts"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          color: "var(--text-secondary)",
          marginBottom: "24px",
          fontSize: "0.9rem",
        }}
      >
        <ArrowLeft size={16} />
        Back to Registry
      </Link>

      {/* Header Profile */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "20px",
          marginBottom: "32px",
          borderBottom: "1px solid var(--border-color)",
          paddingBottom: "24px",
        }}
      >
        <div>
          <h2
            style={{ fontSize: "1.8rem", color: "var(--text-primary)", marginBottom: "8px" }}
          >
            {contract.name}
          </h2>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: "0.85rem",
                color: "var(--text-secondary)",
                background: "var(--bg-tertiary)",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "1px solid var(--border-color)",
              }}
            >
              {contract.type}
            </span>
            <span className={`badge ${contract.status}`}>
              {contract.status}
            </span>
            <span className={`badge ${contract.riskScore}`}>
              Risk: {contract.riskScore}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          {contract.fileId ? (
            <a
              href={downloadUrl}
              download={contract.fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <Download size={16} />
              Download Attachment
            </a>
          ) : (
            <button
              className="btn btn-secondary"
              disabled
              title="No attachment file uploaded"
            >
              <Download size={16} />
              No Attachment
            </button>
          )}
          <button className="btn btn-danger" onClick={handleDelete}>
            <Trash2 size={16} />
            Delete Registry
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid-dashboard-main">
        {/* Left Side: Tabs */}
        <div>
          <div className="tabs-header">
            <button
              className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              Overview
            </button>
            <button
              className={`tab-btn ${activeTab === "clauses" ? "active" : ""}`}
              onClick={() => setActiveTab("clauses")}
            >
              AI Clauses ({contract.clauses?.length || 0})
            </button>
            <button
              className={`tab-btn ${activeTab === "risks" ? "active" : ""}`}
              onClick={() => setActiveTab("risks")}
            >
              Risk Analysis ({contract.risks?.length || 0})
            </button>
            <button
              className={`tab-btn ${activeTab === "text" ? "active" : ""}`}
              onClick={() => setActiveTab("text")}
            >
              Document Body
            </button>
          </div>

          <div style={{ marginTop: "24px" }}>
            {/* Tab Panel: Overview */}
            {activeTab === "overview" && (
              <div
                className="card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "30px",
                }}
              >
                <div>
                  <h4
                    style={{
                      fontSize: "1rem",
                      color: "var(--text-secondary)",
                      marginBottom: "14px",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Contracting Parties
                  </h4>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {contract.parties?.map((party, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          padding: "14px",
                          background: "rgba(255, 255, 255, 0.015)",
                          borderRadius: "8px",
                          border: "1px solid var(--border-color)",
                          fontWeight: 600,
                        }}
                      >
                        <span
                          style={{
                            width: "24px",
                            height: "24px",
                            borderRadius: "50%",
                            background: "var(--bg-tertiary)",
                            border: "1px solid var(--border-color)",
                            display: "flex",
                            alignItems: "center",
                            fontSize: "0.75rem",
                            color: "var(--accent-light)",
                            justifyContent: "center",
                          }}
                        >
                          {idx + 1}
                        </span>
                        {party}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4
                    style={{
                      fontSize: "1rem",
                      color: "var(--text-secondary)",
                      marginBottom: "14px",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    Key Term Dates
                  </h4>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-item-label">Effective Date</span>
                      <span
                        className="detail-item-value"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <Calendar size={16} style={{ color: "var(--cyan)" }} />
                        {contract.effectiveDate || "—"}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-item-label">Expiry Date</span>
                      <span
                        className="detail-item-value"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <Calendar size={16} style={{ color: "var(--cyan)" }} />
                        {contract.expiryDate || "Indefinite"}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-item-label">
                        Renewal Notice Deadline
                      </span>
                      <span
                        className="detail-item-value"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <Calendar
                          size={16}
                          style={{ color: "var(--color-warning)" }}
                        />
                        {contract.renewalDate || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Panel: Clauses */}
            {activeTab === "clauses" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                {contract.clauses && contract.clauses.length > 0 ? (
                  contract.clauses.map((clause, idx) => (
                    <div
                      key={idx}
                      className="card clause-box"
                      style={{ margin: 0 }}
                    >
                      <div className="clause-header">
                        <span className="clause-title">
                          <Sparkles size={16} />
                          {clause.title}
                        </span>
                        <span
                          className="badge low"
                          style={{ fontSize: "0.65rem", padding: "2px 6px" }}
                        >
                          Verified
                        </span>
                      </div>
                      <p className="clause-text">{clause.text}</p>
                    </div>
                  ))
                ) : (
                  <div
                    className="card"
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "var(--text-secondary)",
                    }}
                  >
                    No AI clauses found or extracted for this contract.
                  </div>
                )}
              </div>
            )}

            {/* Tab Panel: Risks */}
            {activeTab === "risks" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                {contract.risks && contract.risks.length > 0 ? (
                  contract.risks.map((risk, idx) => (
                    <div
                      key={idx}
                      className={`risk-alert-item ${risk.severity}`}
                      style={{ margin: 0 }}
                    >
                      <div className="risk-icon-area">
                        <AlertTriangle size={18} />
                      </div>
                      <div>
                        <div className="risk-alert-title">{risk.title}</div>
                        <div
                          className="risk-alert-desc"
                          style={{ marginTop: "4px" }}
                        >
                          {risk.description}
                        </div>
                        <div style={{ marginTop: "10px" }}>
                          <span
                            className={`badge ${risk.severity}`}
                            style={{ fontSize: "0.65rem", padding: "2px 6px" }}
                          >
                            Severity: {risk.severity}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div
                    className="card"
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "var(--text-secondary)",
                      background: "var(--success-glow)",
                      borderColor: "rgba(16, 185, 129, 0.2)",
                    }}
                  >
                    <CheckCircle2
                      size={32}
                      style={{
                        color: "var(--color-success)",
                        marginBottom: "12px",
                        margin: "0 auto 10px auto",
                      }}
                    />
                    <h4 style={{ color: "var(--text-primary)", marginBottom: "4px" }}>
                      No Legal Risks Flagged
                    </h4>
                    <p style={{ fontSize: "0.85rem" }}>
                      This agreement is evaluated as highly compliant or clean
                      of high-liability wording.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab Panel: Raw Document Text */}
            {activeTab === "text" && (
              <div className="card" style={{ padding: 0 }}>
                {/* Search document text input */}
                <div
                  style={{
                    padding: "16px",
                    borderBottom: "1px solid var(--border-color)",
                    display: "flex",
                    gap: "12px",
                  }}
                >
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Find in document text..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    style={{ fontSize: "0.85rem", padding: "8px 12px" }}
                  />
                  {searchText && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => setSearchText("")}
                      style={{ fontSize: "0.80rem", padding: "8px 12px" }}
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div
                  style={{
                    padding: "24px",
                    maxHeight: "550px",
                    overflowY: "auto",
                    background: "rgba(45, 37, 30, 0.04)",
                    borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
                  }}
                >
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      fontFamily: "monospace",
                      fontSize: "0.85rem",
                      color: "var(--text-secondary)",
                      lineHeight: "1.7",
                      margin: 0,
                    }}
                  >
                    {getHighlightedText(
                      contract.text || "No document body text extracted.",
                      searchText,
                    )}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Quick Stats & Management */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Metadata Sidebar Card */}
          <div className="card">
            <h3
              style={{
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <ShieldAlert size={18} style={{ color: "var(--accent-light)" }} />
              Contract Assessment
            </h3>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "4px" }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    textTransform: "uppercase",
                    color: "var(--text-muted)",
                  }}
                >
                  Financial Exposure
                </span>
                <span
                  style={{
                    fontSize: "1.6rem",
                    fontWeight: 700,
                    color:
                      contract.value > 0 ? "var(--color-success)" : "inherit",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {contract.value > 0 ? (
                    <>
                      <DollarSign size={20} />
                      {formatCurrency(contract.value).replace("$", "")}
                    </>
                  ) : (
                    "Non-Monetary"
                  )}
                </span>
              </div>

              <div
                style={{
                  borderTop: "1px solid var(--border-color)",
                  paddingTop: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    textTransform: "uppercase",
                    color: "var(--text-muted)",
                  }}
                >
                  Renewal Framework
                </span>
                <span
                  style={{
                    fontSize: "0.95rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    textTransform: "capitalize",
                  }}
                >
                  {contract.renewalType} renewal Notice
                </span>
              </div>

              {contract.fileName && (
                <div
                  style={{
                    borderTop: "1px solid var(--border-color)",
                    paddingTop: "16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                      color: "var(--text-muted)",
                    }}
                  >
                    File Metadata
                  </span>
                  <span
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 500,
                      color: "var(--text-secondary)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {contract.fileName}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Status Administration Card */}
          <div className="card">
            <h3 style={{ marginBottom: "16px" }}>Administrative Actions</h3>
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginBottom: "20px",
              }}
            >
              Adjust active statuses based on renewal compliance or contract
              renegotiation.
            </p>

            <div className="form-group" style={{ marginBottom: "16px" }}>
              <label className="form-label">Update Contract Status</label>
              <select
                className="form-control"
                value={contract.status}
                onChange={(e) => handleStatusChange(e.target.value as any)}
                disabled={updatingStatus}
                style={{ background: "var(--bg-tertiary)" }}
              >
                <option value="active">Active</option>
                <option value="pending">Pending Renewal</option>
                <option value="renewed">Renewed</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {statusMessage && (
              <div
                style={{
                  fontSize: "0.8rem",
                  color: "var(--color-success)",
                  background: "var(--success-glow)",
                  border: "1px solid rgba(16,185,129,0.3)",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  textAlign: "center",
                }}
              >
                {statusMessage}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
