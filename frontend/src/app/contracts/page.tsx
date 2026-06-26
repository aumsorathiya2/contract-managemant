"use client";

import React, { useEffect, useState } from "react";
import { contractService } from "@/utils/appwrite";
import { Contract } from "@/utils/mockData";
import {
  Search,
  Eye,
  Filter,
  ArrowUpDown,
  Calendar,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

export default function ContractsDirectory() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [filteredContracts, setFilteredContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "value" | "date">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const fetchContracts = async () => {
    setLoading(true);
    try {
      const data = await contractService.list();
      setContracts(data);
      setFilteredContracts(data);
    } catch (error) {
      console.error("Error loading contracts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();

    // Listen for database resets or updates
    window.addEventListener("appwrite-config-changed", fetchContracts);
    window.addEventListener("contracts-database-updated", fetchContracts);
    return () => {
      window.removeEventListener("appwrite-config-changed", fetchContracts);
      window.removeEventListener("contracts-database-updated", fetchContracts);
    };
  }, []);

  // Filter and Search effect
  useEffect(() => {
    let result = [...contracts];

    // 1. Search filter (cross-field: name, type, parties, and full-text body content!)
    if (searchQuery.trim().length > 0) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          (c.type && c.type.toLowerCase().includes(query)) ||
          c.parties.some((p) => p.toLowerCase().includes(query)) ||
          (c.text && c.text.toLowerCase().includes(query)),
      );
    }

    // 2. Risk filter
    if (riskFilter !== "all") {
      result = result.filter((c) => c.riskScore === riskFilter);
    }

    // 3. Type filter
    if (typeFilter !== "all") {
      result = result.filter((c) => c.type === typeFilter);
    }

    // 4. Status filter
    if (statusFilter !== "all") {
      result = result.filter((c) => c.status === statusFilter);
    }

    // 5. Sorting
    result.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === "value") {
        comparison = a.value - b.value;
      } else if (sortBy === "date") {
        const dateA = a.effectiveDate ? new Date(a.effectiveDate).getTime() : 0;
        const dateB = b.effectiveDate ? new Date(b.effectiveDate).getTime() : 0;
        comparison = dateA - dateB;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    setFilteredContracts(result);
  }, [
    contracts,
    searchQuery,
    riskFilter,
    typeFilter,
    statusFilter,
    sortBy,
    sortOrder,
  ]);

  // Extract unique types for dropdown
  const uniqueTypes = Array.from(
    new Set(contracts.map((c) => c.type).filter(Boolean)),
  );

  const handleSort = (field: "name" | "value" | "date") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading) {
    return (
      <div className="page-body">
        <div className="processing-container" style={{ minHeight: "60vh" }}>
          <div className="scanner-ring"></div>
          <p>Analyzing contract repository...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-body">
      {/* Title */}
      <div className="section-title-area">
        <div>
          <h2 className="section-title">Contract Registry</h2>
          <p style={{ marginTop: "6px" }}>
            Browse, query, and filter through all uploaded contract documents
            and parsed metadata.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar Card */}
      <div className="card" style={{ marginBottom: "24px", padding: "20px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            alignItems: "center",
          }}
        >
          {/* Search Box */}
          <div style={{ flex: 2, minWidth: "280px", position: "relative" }}>
            <Search
              size={18}
              style={{
                position: "absolute",
                left: "14px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
              }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: "42px" }}
              placeholder="Search by title, parties, clause details, or full text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Type Filter */}
          <div style={{ flex: 1, minWidth: "150px", position: "relative" }}>
            <select
              className="form-control"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ background: "var(--bg-tertiary)", paddingRight: "24px" }}
            >
              <option value="all">All Types</option>
              {uniqueTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Risk Filter */}
          <div style={{ flex: 1, minWidth: "150px" }}>
            <select
              className="form-control"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              style={{ background: "var(--bg-tertiary)" }}
            >
              <option value="all">All Risks</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ flex: 1, minWidth: "150px" }}>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ background: "var(--bg-tertiary)" }}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="pending">Pending</option>
              <option value="renewed">Renewed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Contract Count & Results */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Showing <b>{filteredContracts.length}</b> of <b>{contracts.length}</b>{" "}
          agreements
        </span>

        {/* Sort triggers */}
        <div style={{ display: "flex", gap: "16px", fontSize: "0.85rem" }}>
          <button
            type="button"
            onClick={() => handleSort("name")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "none",
              border: "none",
              color:
                sortBy === "name"
                  ? "var(--accent-light)"
                  : "var(--text-secondary)",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Name {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
          </button>
          <button
            type="button"
            onClick={() => handleSort("value")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "none",
              border: "none",
              color:
                sortBy === "value"
                  ? "var(--accent-light)"
                  : "var(--text-secondary)",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Value {sortBy === "value" && (sortOrder === "asc" ? "↑" : "↓")}
          </button>
          <button
            type="button"
            onClick={() => handleSort("date")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "none",
              border: "none",
              color:
                sortBy === "date"
                  ? "var(--accent-light)"
                  : "var(--text-secondary)",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Date {sortBy === "date" && (sortOrder === "asc" ? "↑" : "↓")}
          </button>
        </div>
      </div>

      {/* Contracts Table */}
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrapper">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Contract Name</th>
                <th>Parties</th>
                <th>Type</th>
                <th>Effective Date</th>
                <th>Expiry Date</th>
                <th>Risk Profile</th>
                <th>Value</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredContracts.length > 0 ? (
                filteredContracts.map((contract) => (
                  <tr key={contract.id}>
                    <td style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                      <Link
                        href={`/contracts/${contract.id}`}
                        style={{ color: "var(--text-primary)", textDecoration: "none" }}
                      >
                        {contract.name}
                      </Link>
                      {contract.fileName && (
                        <div
                          style={{
                            fontSize: "0.7rem",
                            color: "var(--text-muted)",
                            fontWeight: 400,
                            marginTop: "2px",
                          }}
                        >
                          File: {contract.fileName}
                        </div>
                      )}
                    </td>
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
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "0.85rem",
                        }}
                      >
                        <Calendar
                          size={12}
                          style={{ color: "var(--text-muted)" }}
                        />
                        <span>{contract.effectiveDate || "—"}</span>
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "0.85rem",
                        }}
                      >
                        <Calendar
                          size={12}
                          style={{ color: "var(--text-muted)" }}
                        />
                        <span>{contract.expiryDate || "Indefinite"}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${contract.riskScore}`}>
                        {contract.riskScore}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {contract.value > 0 ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "2px",
                            color: "var(--color-success)",
                          }}
                        >
                          <DollarSign size={14} />
                          <span>
                            {formatCurrency(contract.value).replace("$", "")}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link
                        href={`/contracts/${contract.id}`}
                        className="btn btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                      >
                        <Eye size={12} />
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      textAlign: "center",
                      padding: "60px 20px",
                      color: "var(--text-muted)",
                    }}
                  >
                    <AlertCircle
                      size={32}
                      style={{
                        color: "var(--text-muted)",
                        marginBottom: "12px",
                      }}
                    />
                    <h4 style={{ color: "var(--text-primary)", marginBottom: "4px" }}>
                      No contracts match your criteria
                    </h4>
                    <p style={{ fontSize: "0.85rem" }}>
                      Try modifying your search keywords or clearing filter
                      selectors.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
