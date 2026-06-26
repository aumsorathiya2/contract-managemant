"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  LayoutDashboard,
  UploadCloud,
  Settings,
  Database,
  ServerCrash,
  LogOut,
} from "lucide-react";
import { isAppwriteConfigured } from "@/utils/appwrite";
import { useAuth } from "@/components/AuthGuard";

export default function Sidebar() {
  const pathname = usePathname();
  const [dbStatus, setDbStatus] = useState<"demo" | "connected">("demo");
  const { user, logout } = useAuth();

  useEffect(() => {
    // Check connection status on mount and when settings might change
    const checkStatus = () => {
      if (isAppwriteConfigured()) {
        setDbStatus("connected");
      } else {
        setDbStatus("demo");
      }
    };

    checkStatus();

    // Add custom event listener to update connection pill when settings are saved
    window.addEventListener("appwrite-config-changed", checkStatus);
    return () => {
      window.removeEventListener("appwrite-config-changed", checkStatus);
    };
  }, []);

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Contracts", href: "/contracts", icon: FileText },
    { name: "Upload Contract", href: "/upload", icon: UploadCloud },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <FileText size={28} className="brand-icon" />
        <span className="brand-text">IntelContract</span>
      </div>

      <nav style={{ flex: 1 }}>
        <ul className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            // Handle root slash matching precisely and child matching
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <li
                key={item.name}
                className={`nav-item ${isActive ? "active" : ""}`}
              >
                <Link href={item.href}>
                  <Icon size={18} />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {dbStatus === "connected" ? (
          <div
            className="connection-pill connected"
            title="Connected to Appwrite Database"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <Database size={14} />
            <span>Appwrite</span>
            <div className="status-dot pulsing" />
          </div>
        ) : (
          <div
            className="connection-pill demo"
            title="Running in Demo Mode using Local Storage"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <ServerCrash size={14} />
            <span>Demo Mode</span>
            <div className="status-dot" />
          </div>
        )}

        {/* User profile card & logout */}
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            width: '100%'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user.name}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user.email}
              </span>
            </div>
            <button
              onClick={logout}
              type="button"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-danger)',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '4px'
              }}
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
