"use client";

import React, { useState, useEffect } from "react";
import {
  getAppConfig,
  saveAppConfig,
  clearAppConfig,
  isAppwriteConfigured,
} from "@/utils/appwrite";
import {
  Save,
  Trash2,
  Database,
  HelpCircle,
  Key,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { INITIAL_MOCK_CONTRACTS } from "@/utils/mockData";

export default function SettingsPage() {
  const [config, setConfig] = useState({
    endpoint: "",
    projectId: "",
    databaseId: "",
    collectionId: "",
    bucketId: "",
    geminiApiKey: "",
    backendUrl: "",
  });

  const [isSaved, setIsSaved] = useState(false);
  const [isReset, setIsReset] = useState(false);
  const [isDemoDataLoaded, setIsDemoDataLoaded] = useState(false);

  useEffect(() => {
    // Load config on mount
    const savedConfig = getAppConfig();
    setConfig(savedConfig);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setConfig((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAppConfig(config);

    // Dispatch event to notify Sidebar component to update connection badge
    window.dispatchEvent(new Event("appwrite-config-changed"));

    setIsSaved(true);
    setIsReset(false);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleClear = () => {
    if (
      confirm(
        "Are you sure you want to clear your Appwrite configurations? This will revert the app to Demo Mode.",
      )
    ) {
      clearAppConfig();
      setConfig({
        endpoint: "",
        projectId: "",
        databaseId: "",
        collectionId: "",
        bucketId: "",
        geminiApiKey: "",
        backendUrl: "http://localhost:5000",
      });

      window.dispatchEvent(new Event("appwrite-config-changed"));

      setIsReset(true);
      setIsSaved(false);
      setTimeout(() => setIsReset(false), 3000);
    }
  };

  const handleLoadDemoData = () => {
    if (
      confirm(
        "This will reset your local database and load the default demo contracts. Proceed?",
      )
    ) {
      localStorage.setItem(
        "contract_intel_docs",
        JSON.stringify(INITIAL_MOCK_CONTRACTS),
      );
      window.dispatchEvent(new Event("contracts-database-updated"));
      setIsDemoDataLoaded(true);
      setTimeout(() => setIsDemoDataLoaded(false), 3000);
    }
  };

  const isConfigured = isAppwriteConfigured();

  return (
    <div className="page-body">
      <div className="section-title-area">
        <div>
          <h2 className="section-title">System Settings</h2>
          <p style={{ marginTop: "6px" }}>
            Configure your cloud storage, database integrations, and AI
            extraction keys.
          </p>
        </div>
      </div>

      <div className="grid-dashboard-main">
        {/* Settings Form */}
        <div className="card">
          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "24px",
            }}
          >
            <Database size={20} style={{ color: "var(--accent-light)" }} />
            Integration Settings
          </h3>

          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label" htmlFor="endpoint">
                Appwrite API Endpoint
              </label>
              <input
                type="url"
                id="endpoint"
                name="endpoint"
                className="form-control"
                value={config.endpoint}
                onChange={handleChange}
                placeholder="https://cloud.appwrite.io/v1"
                required={!!config.projectId}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="projectId">
                Appwrite Project ID
              </label>
              <input
                type="text"
                id="projectId"
                name="projectId"
                className="form-control"
                value={config.projectId}
                onChange={handleChange}
                placeholder="project_id"
                required={!!config.endpoint}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="databaseId">
                  Appwrite Database ID
                </label>
                <input
                  type="text"
                  id="databaseId"
                  name="databaseId"
                  className="form-control"
                  value={config.databaseId}
                  onChange={handleChange}
                  placeholder="database_id"
                  required={!!config.projectId}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="collectionId">
                  Appwrite Collection ID
                </label>
                <input
                  type="text"
                  id="collectionId"
                  name="collectionId"
                  className="form-control"
                  value={config.collectionId}
                  onChange={handleChange}
                  placeholder="contracts_collection"
                  required={!!config.projectId}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="bucketId">
                Appwrite Storage Bucket ID
              </label>
              <input
                type="text"
                id="bucketId"
                name="bucketId"
                className="form-control"
                value={config.bucketId}
                onChange={handleChange}
                placeholder="contracts_bucket"
              />
            </div>

            <div
              style={{
                margin: "30px 0 20px 0",
                borderTop: "1px solid var(--border-color)",
              }}
            ></div>

            <h3
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "20px",
              }}
            >
              <Database size={18} style={{ color: "var(--accent-light)" }} />
              Backend Server Settings
            </h3>

            <div className="form-group" style={{ marginBottom: "24px" }}>
              <label className="form-label" htmlFor="backendUrl">
                Backend API Server URL
              </label>
              <input
                type="url"
                id="backendUrl"
                name="backendUrl"
                className="form-control"
                value={config.backendUrl}
                onChange={handleChange}
                placeholder="http://localhost:5000"
                required
              />
              <p
                style={{
                  fontSize: "0.8rem",
                  marginTop: "6px",
                  color: "var(--text-muted)",
                }}
              >
                The HTTP URL endpoint where your Express backend server is
                hosting extraction routes.
              </p>
            </div>

            <div
              style={{
                margin: "20px 0",
                borderTop: "1px solid var(--border-color)",
              }}
            ></div>

            <h3
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "20px",
              }}
            >
              <Key size={18} style={{ color: "var(--cyan)" }} />
              Artificial Intelligence Key
            </h3>

            <div className="form-group">
              <label className="form-label" htmlFor="geminiApiKey">
                Gemini API Key (Optional)
              </label>
              <input
                type="password"
                id="geminiApiKey"
                name="geminiApiKey"
                className="form-control"
                value={config.geminiApiKey}
                onChange={handleChange}
                placeholder="AIzaSy..."
              />
              <p
                style={{
                  fontSize: "0.8rem",
                  marginTop: "6px",
                  color: "var(--text-muted)",
                }}
              >
                Used directly on the server to extract key terms and evaluate
                risks. If left blank, the platform utilizes smart
                heuristic-based templates.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12px",
                marginTop: "30px",
              }}
            >
              <div style={{ display: "flex", gap: "12px" }}>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} />
                  Save Configurations
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClear}
                  disabled={!config.endpoint}
                >
                  <Trash2 size={16} />
                  Reset to Demo
                </button>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLoadDemoData}
                style={{
                  borderColor: "rgba(6, 182, 212, 0.3)",
                  color: "var(--cyan)",
                }}
              >
                <RefreshCw size={16} />
                Reset Demo Data
              </button>
            </div>

            {isSaved && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "12px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--success-glow)",
                  border: "1px solid var(--color-success)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <CheckCircle2
                  size={16}
                  style={{ color: "var(--color-success)" }}
                />
                <span>
                  Configurations updated successfully! The system is now
                  integrated.
                </span>
              </div>
            )}

            {isReset && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "12px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--warning-glow)",
                  border: "1px solid var(--color-warning)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <CheckCircle2
                  size={16}
                  style={{ color: "var(--color-warning)" }}
                />
                <span>
                  Settings cleared. Operating in Local Storage Demo Mode.
                </span>
              </div>
            )}

            {isDemoDataLoaded && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "12px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--info-glow)",
                  border: "1px solid var(--cyan)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <CheckCircle2 size={16} style={{ color: "var(--cyan)" }} />
                <span>Local demo database has been re-populated.</span>
              </div>
            )}
          </form>
        </div>

        {/* Database Guide */}
        <div className="card" style={{ height: "fit-content" }}>
          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "20px",
            }}
          >
            <HelpCircle size={20} style={{ color: "var(--cyan)" }} />
            Appwrite Schema Setup
          </h3>
          <p style={{ fontSize: "0.9rem", marginBottom: "16px" }}>
            To utilize real Appwrite database collections instead of Demo Mode,
            create a database and collection in your Appwrite console:
          </p>

          <ol
            style={{
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              paddingLeft: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <li>
              Create a new collection named <code>contracts</code>.
            </li>
            <li>
              Create the following **Attributes** in the collection:
              <div
                style={{
                  background: "var(--bg-secondary)",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  marginTop: "8px",
                  fontSize: "0.75rem",
                  fontFamily: "monospace",
                }}
              >
                <ul
                  style={{
                    listStyle: "none",
                    paddingLeft: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  <li>
                    <code>name</code> : String (255)
                  </li>
                  <li>
                    <code>type</code> : String (50)
                  </li>
                  <li>
                    <code>parties</code> : String (1000) - JSON array
                  </li>
                  <li>
                    <code>effectiveDate</code> : String (20)
                  </li>
                  <li>
                    <code>expiryDate</code> : String (20)
                  </li>
                  <li>
                    <code>renewalDate</code> : String (20)
                  </li>
                  <li>
                    <code>renewalType</code> : String (20)
                  </li>
                  <li>
                    <code>value</code> : Float or Integer
                  </li>
                  <li>
                    <code>riskScore</code> : String (20)
                  </li>
                  <li>
                    <code>status</code> : String (20)
                  </li>
                  <li>
                    <code>risks</code> : String (5000) - JSON array
                  </li>
                  <li>
                    <code>clauses</code> : String (10000) - JSON array
                  </li>
                  <li>
                    <code>text</code> : String (50000) - Large text
                  </li>
                  <li>
                    <code>fileId</code> : String (100)
                  </li>
                  <li>
                    <code>fileName</code> : String (255)
                  </li>
                </ul>
              </div>
            </li>
            <li>
              In the <b>Settings</b> tab of the collection, add a document
              permission role:
              <br />
              Set <b>Role: Any</b> with <b>Create, Read, Update, and Delete</b>{" "}
              selected (or lock down as required).
            </li>
            <li>
              Create a Storage Bucket named <code>contracts-bucket</code>, and
              configure its permissions to allow read/write access.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
