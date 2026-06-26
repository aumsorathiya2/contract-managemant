"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { contractService, getAppConfig } from "@/utils/appwrite";

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File Upload states
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extraction states
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [rawText, setRawText] = useState<string>("");

  // Database Save states
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form edit fields
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState("");
  const [formParties, setFormParties] = useState("");
  const [formEffectiveDate, setFormEffectiveDate] = useState("");
  const [formExpiryDate, setFormExpiryDate] = useState("");
  const [formRenewalDate, setFormRenewalDate] = useState("");
  const [formRenewalType, setFormRenewalType] = useState<
    "automatic" | "manual" | "none"
  >("automatic");
  const [formValue, setFormValue] = useState(0);
  const [formRiskScore, setFormRiskScore] = useState<"low" | "medium" | "high">(
    "low",
  );
  const [formRisks, setFormRisks] = useState<
    {
      title: string;
      description: string;
      severity: "low" | "medium" | "high";
    }[]
  >([]);
  const [formClauses, setFormClauses] = useState<
    { title: string; text: string }[]
  >([]);

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    setError(null);

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      validateAndProcessFile(droppedFiles[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const validateAndProcessFile = (selectedFile: File) => {
    const ext = selectedFile.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf" && ext !== "docx") {
      setError("Unsupported file type. Please upload a PDF or DOCX file.");
      return;
    }
    setFile(selectedFile);
    processFileExtraction(selectedFile);
  };

  // Call Server-side API for text parsing and Gemini extraction
  const processFileExtraction = async (selectedFile: File) => {
    setUploading(true);
    setError(null);
    try {
      const config = getAppConfig();
      const formData = new FormData();
      formData.append("file", selectedFile);

      const backendUrl = config.backendUrl || "http://localhost:5000";
      const response = await fetch(`${backendUrl}/api/extract`, {
        method: "POST",
        body: formData,
        headers: {
          "x-gemini-key": config.geminiApiKey || "",
        },
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to extract document metadata");
      }

      const result = await response.json();
      const data = result.data;

      // Populate states with API result
      setParsedData(data);
      setRawText(result.text);

      setFormName(data.name || selectedFile.name.replace(/\.[^/.]+$/, ""));
      setFormType(data.type || "Contract");
      setFormParties(data.parties ? data.parties.join(", ") : "");
      setFormEffectiveDate(data.effectiveDate || "");
      setFormExpiryDate(data.expiryDate || "");
      setFormRenewalDate(data.renewalDate || "");
      setFormRenewalType(data.renewalType || "automatic");
      setFormValue(data.value || 0);
      setFormRiskScore(data.riskScore || "low");
      setFormRisks(data.risks || []);
      setFormClauses(data.clauses || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Error occurred while processing file.");
      setFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveToDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setSaving(true);
    setError(null);

    try {
      // 1. Upload file attachment
      const fileId = await contractService.uploadFile(file);

      // 2. Format parties array
      const partiesArray = formParties
        .split(",")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      // 3. Create document record
      const contractRecord = {
        name: formName,
        type: formType,
        parties: partiesArray,
        effectiveDate: formEffectiveDate,
        expiryDate: formExpiryDate,
        renewalDate: formRenewalDate,
        renewalType: formRenewalType,
        value: formValue,
        riskScore: formRiskScore,
        status: "active" as const, // Default active status
        risks: formRisks,
        clauses: formClauses,
        text: rawText,
        fileId: fileId,
        fileName: file.name,
      };

      const newContract = await contractService.create(contractRecord);

      // Notify other pages that data has changed
      window.dispatchEvent(new Event("contracts-database-updated"));

      setSaveSuccess(true);
      setTimeout(() => {
        router.push(`/contracts/${newContract.id}`);
      }, 1500);
    } catch (err: any) {
      console.error("Database write error:", err);
      setError(`Failed to save to database: ${err.message}`);
      setSaving(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setParsedData(null);
    setRawText("");
    setError(null);
  };

  const handleAddRisk = () => {
    setFormRisks([
      ...formRisks,
      { title: "New Detected Risk", description: "", severity: "low" },
    ]);
  };

  const handleRemoveRisk = (index: number) => {
    const updated = [...formRisks];
    updated.splice(index, 1);
    setFormRisks(updated);
  };

  const handleRiskChange = (index: number, field: string, value: string) => {
    const updated = [...formRisks];
    updated[index] = { ...updated[index], [field]: value };
    setFormRisks(updated);
  };

  const handleAddClause = () => {
    setFormClauses([...formClauses, { title: "New Clause", text: "" }]);
  };

  const handleRemoveClause = (index: number) => {
    const updated = [...formClauses];
    updated.splice(index, 1);
    setFormClauses(updated);
  };

  const handleClauseChange = (index: number, field: string, value: string) => {
    const updated = [...formClauses];
    updated[index] = { ...updated[index], [field]: value };
    setFormClauses(updated);
  };

  return (
    <div className="page-body">
      <div className="section-title-area">
        <div>
          <h2 className="section-title">Upload Legal Contracts</h2>
          <p style={{ marginTop: "6px" }}>
            Upload a PDF or DOCX file to extract key clauses, detect
            liabilities, and set renewal alerts.
          </p>
        </div>
      </div>

      {error && (
        <div
          className="risk-alert-item high"
          style={{
            margin: "0 0 24px 0",
            padding: "16px",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div className="risk-icon-area">
            <AlertCircle size={18} />
          </div>
          <div>
            <div className="risk-alert-title">Processing Error</div>
            <div className="risk-alert-desc">{error}</div>
          </div>
        </div>
      )}

      {/* State 1: File Dropzone */}
      {!file && !uploading && !parsedData && (
        <div
          className={`upload-zone ${dragging ? "dragging" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: "none" }}
            accept=".pdf,.docx"
            onChange={handleFileSelect}
          />
          <div className="upload-icon-container">
            <UploadCloud size={32} />
          </div>
          <div className="upload-title">
            Drag & drop your contract file here
          </div>
          <div className="upload-desc">
            Supports PDF and Word Document (DOCX) files up to 25MB. Files are
            analyzed securely.
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: "8px" }}
          >
            Browse local files
          </button>
        </div>
      )}

      {/* State 2: AI Loading Spinner */}
      {uploading && (
        <div className="card" style={{ padding: "60px 40px" }}>
          <div className="processing-container">
            <div className="scanner-ring"></div>
            <div style={{ marginTop: "10px" }}>
              <h3 style={{ fontSize: "1.25rem", marginBottom: "8px" }}>
                Extracting Contract Intelligence
              </h3>
              <p
                style={{
                  maxWidth: "400px",
                  margin: "0 auto",
                  fontSize: "0.9rem",
                }}
              >
                Reading document stream, cataloging legal terms, identifying
                potential liability risks, and drafting clause extractions...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* State 3: Extraction Review Form */}
      {parsedData && !uploading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {saveSuccess && (
            <div
              style={{
                padding: "16px",
                borderRadius: "var(--radius-md)",
                background: "var(--success-glow)",
                border: "1px solid var(--color-success)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "1rem",
                fontWeight: 600,
              }}
            >
              <CheckCircle2
                size={20}
                style={{ color: "var(--color-success)" }}
              />
              <span>
                Contract verified and committed to database! Redirecting to
                review portal...
              </span>
            </div>
          )}

          <form onSubmit={handleSaveToDatabase} className="grid-dashboard-main">
            {/* Left Column: Core Fields & Clauses */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "24px" }}
            >
              <div className="card">
                <h3
                  style={{
                    marginBottom: "24px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <FileText
                    size={18}
                    style={{ color: "var(--accent-light)" }}
                  />
                  Review Contract Details
                </h3>

                <div className="form-group">
                  <label className="form-label" htmlFor="formName">
                    Contract Name
                  </label>
                  <input
                    type="text"
                    id="formName"
                    className="form-control"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="formType">
                      Agreement Type
                    </label>
                    <input
                      type="text"
                      id="formType"
                      className="form-control"
                      value={formType}
                      onChange={(e) => setFormType(e.target.value)}
                      placeholder="e.g. NDA, SaaS Agreement, Lease"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="formValue">
                      Valuation (USD)
                    </label>
                    <input
                      type="number"
                      id="formValue"
                      className="form-control"
                      value={formValue}
                      onChange={(e) => setFormValue(Number(e.target.value))}
                      placeholder="0 for non-monetary agreements"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="formParties">
                    Contracting Parties (Comma separated)
                  </label>
                  <input
                    type="text"
                    id="formParties"
                    className="form-control"
                    value={formParties}
                    onChange={(e) => setFormParties(e.target.value)}
                    placeholder="Company A, Company B"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="formEffectiveDate">
                      Effective Date
                    </label>
                    <input
                      type="date"
                      id="formEffectiveDate"
                      className="form-control"
                      value={formEffectiveDate}
                      onChange={(e) => setFormEffectiveDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="formExpiryDate">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      id="formExpiryDate"
                      className="form-control"
                      value={formExpiryDate}
                      onChange={(e) => setFormExpiryDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="formRenewalDate">
                      Renewal Notice Date
                    </label>
                    <input
                      type="date"
                      id="formRenewalDate"
                      className="form-control"
                      value={formRenewalDate}
                      onChange={(e) => setFormRenewalDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="formRenewalType">
                      Renewal Protocol
                    </label>
                    <select
                      id="formRenewalType"
                      className="form-control"
                      value={formRenewalType}
                      onChange={(e) =>
                        setFormRenewalType(e.target.value as any)
                      }
                      style={{ background: "var(--bg-tertiary)" }}
                    >
                      <option value="automatic">Automatic Renewal</option>
                      <option value="manual">Manual Renewal Notice</option>
                      <option value="none">Fixed Term / No Renewal</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Extracted Clauses Section */}
              <div className="card">
                <div
                  className="section-title-area"
                  style={{ marginBottom: "20px" }}
                >
                  <h3
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <FileText size={18} style={{ color: "var(--cyan)" }} />
                    Extracted Legal Clauses
                  </h3>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleAddClause}
                    style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                  >
                    <Plus size={12} /> Add Clause
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {formClauses.map((clause, idx) => (
                    <div key={idx} className="clause-box" style={{ margin: 0 }}>
                      <div className="clause-header">
                        <input
                          type="text"
                          className="form-control"
                          value={clause.title}
                          onChange={(e) =>
                            handleClauseChange(idx, "title", e.target.value)
                          }
                          style={{
                            maxWidth: "300px",
                            fontWeight: 600,
                            color: "var(--accent-light)",
                            background: "transparent",
                            border: "none",
                            borderBottom: "1px dashed var(--border-color)",
                            borderRadius: 0,
                            padding: "4px",
                          }}
                          placeholder="Clause Title"
                          required
                        />
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleRemoveClause(idx)}
                          style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={clause.text}
                        onChange={(e) =>
                          handleClauseChange(idx, "text", e.target.value)
                        }
                        style={{
                          marginTop: "10px",
                          resize: "vertical",
                          fontSize: "0.9rem",
                          color: "var(--text-secondary)",
                        }}
                        placeholder="Copy clause wording here..."
                        required
                      />
                    </div>
                  ))}
                  {formClauses.length === 0 && (
                    <p
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "0.9rem",
                        textAlign: "center",
                        padding: "20px",
                      }}
                    >
                      No clauses extracted.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Risk Profiler & Actions */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "24px" }}
            >
              <div className="card">
                <div
                  className="section-title-area"
                  style={{ marginBottom: "20px" }}
                >
                  <h3
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <AlertCircle
                      size={18}
                      style={{ color: "var(--color-danger)" }}
                    />
                    Risk Matrix Settings
                  </h3>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleAddRisk}
                    style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                  >
                    <Plus size={12} /> Add Risk
                  </button>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="formRiskScore">
                    Overall Risk Category
                  </label>
                  <select
                    id="formRiskScore"
                    className="form-control"
                    value={formRiskScore}
                    onChange={(e) => setFormRiskScore(e.target.value as any)}
                    style={{ background: "var(--bg-tertiary)" }}
                  >
                    <option value="low">Low Risk Profile</option>
                    <option value="medium">Medium Risk Profile</option>
                    <option value="high">High Risk Profile</option>
                  </select>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                    marginTop: "20px",
                  }}
                >
                  {formRisks.map((risk, idx) => (
                    <div
                      key={idx}
                      className={`risk-alert-item ${risk.severity}`}
                      style={{
                        margin: 0,
                        padding: "16px",
                        flexDirection: "column",
                        gap: "8px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="text"
                          className="form-control"
                          value={risk.title}
                          onChange={(e) =>
                            handleRiskChange(idx, "title", e.target.value)
                          }
                          style={{
                            fontWeight: 600,
                            color: "#fff",
                            background: "transparent",
                            border: "none",
                            borderBottom: "1px dashed rgba(255,255,255,0.2)",
                            borderRadius: 0,
                            padding: "4px",
                            maxWidth: "75%",
                          }}
                          placeholder="Risk Title"
                          required
                        />
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleRemoveRisk(idx)}
                          style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={risk.description}
                        onChange={(e) =>
                          handleRiskChange(idx, "description", e.target.value)
                        }
                        style={{
                          background: "rgba(0,0,0,0.1)",
                          fontSize: "0.85rem",
                        }}
                        placeholder="Risk explanation..."
                        required
                      />
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          marginTop: "4px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          Severity:
                        </span>
                        <select
                          className="form-control"
                          value={risk.severity}
                          onChange={(e) =>
                            handleRiskChange(
                              idx,
                              "severity",
                              e.target.value as any,
                            )
                          }
                          style={{
                            padding: "2px 6px",
                            fontSize: "0.75rem",
                            background: "var(--bg-tertiary)",
                            width: "auto",
                          }}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>
                  ))}
                  {formRisks.length === 0 && (
                    <p
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "0.9rem",
                        textAlign: "center",
                        padding: "20px",
                        border: "1px dashed var(--border-color)",
                        borderRadius: "var(--radius-md)",
                      }}
                    >
                      No specific legal risks detected.
                    </p>
                  )}
                </div>
              </div>

              {/* Action Portal */}
              <div
                className="card"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(6, 182, 212, 0.04) 100%)",
                  borderColor: "var(--accent-glow-strong)",
                }}
              >
                <h3 style={{ marginBottom: "16px" }}>Commit Contract</h3>
                <p style={{ fontSize: "0.85rem", marginBottom: "24px" }}>
                  Please confirm that the extracted dates and clauses are
                  correct. Saving will upload the file attachment and build the
                  registry index.
                </p>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ width: "100%" }}
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <RefreshCw
                          size={16}
                          className="spinner-ring"
                          style={{ animation: "spin 1s linear infinite" }}
                        />
                        Saving to Database...
                      </>
                    ) : (
                      <>
                        Save to Database
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: "100%" }}
                    onClick={handleReset}
                    disabled={saving}
                  >
                    Cancel & Discard
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
