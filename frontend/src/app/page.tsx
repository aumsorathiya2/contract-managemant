"use client";

import React, { useEffect, useState } from "react";
import { contractService } from "@/utils/appwrite";
import { Contract } from "@/utils/mockData";
import {
  FileText,
  AlertTriangle,
  TrendingUp,
  Calendar,
  ArrowUpRight,
  Plus,
  Eye,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function Dashboard() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContracts = async () => {
    setLoading(true);
    try {
      const data = await contractService.list();
      setContracts(data);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();

    // Refresh dashboard if settings change or data updates
    window.addEventListener("appwrite-config-changed", fetchContracts);
    window.addEventListener("contracts-database-updated", fetchContracts);
    return () => {
      window.removeEventListener("appwrite-config-changed", fetchContracts);
      window.removeEventListener("contracts-database-updated", fetchContracts);
    };
  }, []);

  if (loading) {
    return (
      <div className="page-body">
        <div className="processing-container" style={{ minHeight: "60vh" }}>
          <div className="scanner-ring"></div>
          <p>Loading analytics intelligence dashboard...</p>
        </div>
      </div>
    );
  }

  // Analytics Calculations
  const totalContracts = contracts.length;
  const activeContracts = contracts.filter((c) => c.status === "active");
  const totalValue = activeContracts.reduce((sum, c) => sum + c.value, 0);
  const highRiskCount = activeContracts.filter(
    (c) => c.riskScore === "high",
  ).length;

  // Calculate approaching renewals (within 90 days from today)
  const today = new Date();
  const ninetyDaysFromNow = new Date();
  ninetyDaysFromNow.setDate(today.getDate() + 90);

  const upcomingRenewals = contracts.filter((c) => {
    if (c.status !== "active" || !c.renewalDate) return false;
    const rDate = new Date(c.renewalDate);
    // If the renewal date is within 90 days (either past due but active, or in the future up to 90 days)
    return rDate <= ninetyDaysFromNow;
  });

  // Category statistics
  const categories: { [key: string]: number } = {};
  contracts.forEach((c) => {
    const t = c.type || "Other";
    categories[t] = (categories[t] || 0) + 1;
  });

  const categoryArray = Object.entries(categories)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / totalContracts) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  // Risk profile calculations
  const riskCounts = { high: 0, medium: 0, low: 0 };
  contracts.forEach((c) => {
    riskCounts[c.riskScore] = (riskCounts[c.riskScore] || 0) + 1;
  });

  const highRiskPct = totalContracts
    ? Math.round((riskCounts.high / totalContracts) * 100)
    : 0;
  const medRiskPct = totalContracts
    ? Math.round((riskCounts.medium / totalContracts) * 100)
    : 0;
  const lowRiskPct = totalContracts
    ? Math.round((riskCounts.low / totalContracts) * 100)
    : 0;

  // Format Currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="page-body">
      {/* Header */}
      <div className="section-title-area">
        <div>
          <h2 className="section-title">Contract Intelligence Center</h2>
          <p style={{ marginTop: "6px" }}>
            Legal risk profile, valuation matrices, and contract life cycle
            monitoring.
          </p>
        </div>
        <Link href="/upload" className="btn btn-primary">
          <Plus size={16} />
          Upload Contract
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid-stats">
        <div className="card stat-card">
          <div className="stat-info">
            <h3>Total Repository</h3>
            <div className="stat-value">{totalContracts}</div>
            <div className="stat-change" style={{ color: "var(--text-muted)" }}>
              Contracts uploaded
            </div>
          </div>
          <div className="stat-icon-wrapper">
            <FileText size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-info">
            <h3>Active Valuation</h3>
            <div className="stat-value">{formatCurrency(totalValue)}</div>
            <div
              className="stat-change"
              style={{ color: "var(--color-success)" }}
            >
              <TrendingUp size={14} />
              <span>Across {activeContracts.length} agreements</span>
            </div>
          </div>
          <div
            className="stat-icon-wrapper"
            style={{ color: "var(--color-success)" }}
          >
            <TrendingUp size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-info">
            <h3>Imminent Renewals</h3>
            <div className="stat-value">{upcomingRenewals.length}</div>
            <div
              className="stat-change"
              style={{
                color:
                  upcomingRenewals.length > 0
                    ? "var(--color-warning)"
                    : "var(--text-muted)",
              }}
            >
              <Calendar size={14} />
              <span>Action required &lt; 90 days</span>
            </div>
          </div>
          <div
            className="stat-icon-wrapper"
            style={{
              color:
                upcomingRenewals.length > 0
                  ? "var(--color-warning)"
                  : "var(--text-muted)",
            }}
          >
            <Calendar size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-info">
            <h3>High Risk Exposures</h3>
            <div
              className="stat-value"
              style={{
                color: highRiskCount > 0 ? "var(--color-danger)" : "inherit",
              }}
            >
              {highRiskCount}
            </div>
            <div
              className="stat-change"
              style={{
                color:
                  highRiskCount > 0
                    ? "var(--color-danger)"
                    : "var(--text-muted)",
              }}
            >
              <AlertTriangle size={14} />
              <span>Requires immediate review</span>
            </div>
          </div>
          <div
            className="stat-icon-wrapper"
            style={{
              color:
                highRiskCount > 0 ? "var(--color-danger)" : "var(--text-muted)",
            }}
          >
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid-dashboard-main">
        {/* Charts & Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Custom SVG Charts Card */}
          <div className="card">
            <h3
              style={{
                marginBottom: "24px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Sparkles size={18} style={{ color: "var(--accent-light)" }} />
              Repository Analytics
            </h3>

            <div className="form-row" style={{ gap: "40px" }}>
              {/* Chart A: Categories */}
              <div>
                <h4
                  style={{
                    fontSize: "0.9rem",
                    color: "var(--text-secondary)",
                    marginBottom: "16px",
                    textTransform: "uppercase",
                  }}
                >
                  Categories
                </h4>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {categoryArray.length > 0 ? (
                    categoryArray.map((cat) => (
                      <div key={cat.name}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.85rem",
                            marginBottom: "4px",
                          }}
                        >
                          <span style={{ fontWeight: 500, color: "var(--text-primary)" }}>
                            {cat.name}
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>
                            {cat.count} ({cat.percentage}%)
                          </span>
                        </div>
                        <div
                          style={{
                            width: "100%",
                            height: "8px",
                            background: "var(--bg-tertiary)",
                            borderRadius: "4px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${cat.percentage}%`,
                              height: "100%",
                              background:
                                "linear-gradient(90deg, var(--accent) 0%, var(--cyan) 100%)",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p
                      style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}
                    >
                      No data available.
                    </p>
                  )}
                </div>
              </div>

              {/* Chart B: Risk profile */}
              <div>
                <h4
                  style={{
                    fontSize: "0.9rem",
                    color: "var(--text-secondary)",
                    marginBottom: "16px",
                    textTransform: "uppercase",
                  }}
                >
                  Risk Distribution
                </h4>
                {totalContracts > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "30px",
                      marginTop: "10px",
                    }}
                  >
                    {/* Ring Chart Custom SVG */}
                    <div
                      style={{
                        position: "relative",
                        width: "120px",
                        height: "120px",
                      }}
                    >
                      <svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 42 42"
                        className="donut"
                      >
                        <circle
                          cx="21"
                          cy="21"
                          r="15.915"
                          fill="transparent"
                          stroke="var(--bg-tertiary)"
                          strokeWidth="4"
                        ></circle>

                        {/* High risk stroke (red) */}
                        <circle
                          cx="21"
                          cy="21"
                          r="15.915"
                          fill="transparent"
                          stroke="var(--color-danger)"
                          strokeWidth="4"
                          strokeDasharray={`${highRiskPct} ${100 - highRiskPct}`}
                          strokeDashoffset="25"
                        ></circle>

                        {/* Medium risk stroke (yellow) */}
                        <circle
                          cx="21"
                          cy="21"
                          r="15.915"
                          fill="transparent"
                          stroke="var(--color-warning)"
                          strokeWidth="4"
                          strokeDasharray={`${medRiskPct} ${100 - medRiskPct}`}
                          strokeDashoffset={`${25 - highRiskPct}`}
                        ></circle>

                        {/* Low risk stroke (green) */}
                        <circle
                          cx="21"
                          cy="21"
                          r="15.915"
                          fill="transparent"
                          stroke="var(--color-success)"
                          strokeWidth="4"
                          strokeDasharray={`${lowRiskPct} ${100 - lowRiskPct}`}
                          strokeDashoffset={`${25 - highRiskPct - medRiskPct}`}
                        ></circle>
                      </svg>
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <span style={{ fontSize: "1.4rem", fontWeight: 700 }}>
                          {totalContracts}
                        </span>
                        <span
                          style={{
                            fontSize: "0.65rem",
                            textTransform: "uppercase",
                            color: "var(--text-muted)",
                          }}
                        >
                          Files
                        </span>
                      </div>
                    </div>

                    {/* Legend */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.85rem",
                        }}
                      >
                        <div
                          style={{
                            width: "10px",
                            height: "10px",
                            borderRadius: "50%",
                            backgroundColor: "var(--color-danger)",
                          }}
                        />
                        <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          High Risk
                        </span>
                        <span
                          style={{
                            color: "var(--text-muted)",
                            marginLeft: "auto",
                          }}
                        >
                          {riskCounts.high} ({highRiskPct}%)
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.85rem",
                        }}
                      >
                        <div
                          style={{
                            width: "10px",
                            height: "10px",
                            borderRadius: "50%",
                            backgroundColor: "var(--color-warning)",
                          }}
                        />
                        <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          Medium Risk
                        </span>
                        <span
                          style={{
                            color: "var(--text-muted)",
                            marginLeft: "auto",
                          }}
                        >
                          {riskCounts.medium} ({medRiskPct}%)
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "0.85rem",
                        }}
                      >
                        <div
                          style={{
                            width: "10px",
                            height: "10px",
                            borderRadius: "50%",
                            backgroundColor: "var(--color-success)",
                          }}
                        />
                        <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          Low Risk
                        </span>
                        <span
                          style={{
                            color: "var(--text-muted)",
                            marginLeft: "auto",
                          }}
                        >
                          {riskCounts.low} ({lowRiskPct}%)
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>
                    No risk metadata analyzed yet.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Recent Agreements Table */}
          <div className="card">
            <h3
              style={{
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <FileText size={18} style={{ color: "var(--accent-light)" }} />
              Recently Uploaded Contracts
            </h3>

            <div className="table-wrapper">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Contract Name</th>
                    <th>Parties</th>
                    <th>Type</th>
                    <th>Risk</th>
                    <th>Value</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.length > 0 ? (
                    contracts.slice(0, 5).map((contract) => (
                      <tr key={contract.id}>
                        <td style={{ fontWeight: 600 }}>{contract.name}</td>
                        <td
                          style={{
                            color: "var(--text-secondary)",
                            fontSize: "0.85rem",
                          }}
                        >
                          {contract.parties.join(" vs. ")}
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: "0.8rem",
                              color: "var(--text-secondary)",
                              background: "var(--bg-tertiary)",
                              padding: "4px 8px",
                              borderRadius: "4px",
                              border: "1px solid var(--border-color)",
                            }}
                          >
                            {contract.type}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${contract.riskScore}`}>
                            {contract.riskScore}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>
                          {contract.value > 0
                            ? formatCurrency(contract.value)
                            : "—"}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <Link
                            href={`/contracts/${contract.id}`}
                            className="btn btn-secondary"
                            style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                          >
                            <Eye size={12} />
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          textAlign: "center",
                          color: "var(--text-muted)",
                          padding: "30px",
                        }}
                      >
                        No contracts in the database. Go to the Upload page to
                        import a PDF or DOCX contract.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar Alerts / Renewals list */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Renewal alerts */}
          <div className="card" style={{ height: "100%", minHeight: "400px" }}>
            <h3
              style={{
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Calendar size={18} style={{ color: "var(--color-warning)" }} />
              Renewal Alerts
            </h3>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              {upcomingRenewals.length > 0 ? (
                upcomingRenewals.map((contract) => {
                  const rDate = new Date(contract.renewalDate);
                  const diffTime = rDate.getTime() - today.getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                  let urgencyClass = "low";
                  let urgencyLabel = `In ${diffDays} days`;

                  if (diffDays < 0) {
                    urgencyClass = "high";
                    urgencyLabel = `Overdue by ${Math.abs(diffDays)} days`;
                  } else if (diffDays <= 30) {
                    urgencyClass = "high";
                  } else if (diffDays <= 60) {
                    urgencyClass = "medium";
                  }

                  return (
                    <div
                      key={contract.id}
                      className={`risk-alert-item ${urgencyClass}`}
                      style={{ margin: 0, padding: "16px" }}
                    >
                      <div className="risk-icon-area">
                        <Calendar size={16} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <Link
                          href={`/contracts/${contract.id}`}
                          style={{
                            fontWeight: 600,
                            fontSize: "0.9rem",
                            color: "var(--text-primary)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          {contract.name}
                          <ArrowUpRight
                            size={12}
                            style={{ color: "var(--text-muted)" }}
                          />
                        </Link>
                        <p style={{ fontSize: "0.8rem", marginTop: "4px" }}>
                          Renewal Type:{" "}
                          <span
                            style={{
                              textTransform: "capitalize",
                              color: "var(--text-primary)",
                            }}
                          >
                            {contract.renewalType}
                          </span>
                        </p>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "10px",
                            fontSize: "0.75rem",
                          }}
                        >
                          <span style={{ color: "var(--text-muted)" }}>
                            Date: {contract.renewalDate}
                          </span>
                          <span
                            className={`badge ${urgencyClass}`}
                            style={{ fontSize: "0.65rem", padding: "2px 6px" }}
                          >
                            {urgencyLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    color: "var(--text-muted)",
                    padding: "40px 20px",
                    border: "1px dashed var(--border-color)",
                    borderRadius: "var(--radius-md)",
                  }}
                >
                  <Calendar
                    size={28}
                    style={{ color: "var(--text-muted)", marginBottom: "10px" }}
                  />
                  <p style={{ fontSize: "0.85rem" }}>
                    No active contracts approaching renewal in the next 90 days.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Legal Risk Summary */}
          <div className="card">
            <h3
              style={{
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <ShieldAlert size={18} style={{ color: "var(--color-danger)" }} />
              Exposure Profile
            </h3>

            <p style={{ fontSize: "0.85rem", marginBottom: "20px" }}>
              Aggregated exposure profile calculated across all active files.
            </p>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  background: "rgba(255,255,255,0.01)",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                }}
              >
                <span
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  High Risk Exposure
                </span>
                <span className="badge high">{highRiskCount}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  background: "rgba(255,255,255,0.01)",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                }}
              >
                <span
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Medium Risk Exposure
                </span>
                <span className="badge medium">{riskCounts.medium}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  background: "rgba(255,255,255,0.01)",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                }}
              >
                <span
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Low Risk Exposure
                </span>
                <span className="badge low">{riskCounts.low}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
