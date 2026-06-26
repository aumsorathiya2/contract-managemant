import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";

export const metadata: Metadata = {
  title: "IntelContract - Contract Intelligence Platform",
  description:
    "Manage contracts, extract key terms, track renewals, and detect clause risks using AI and Appwrite.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <AuthGuard>
          <div className="app-container">
            <Sidebar />
            <main className="main-content">{children}</main>
          </div>
        </AuthGuard>
      </body>
    </html>
  );
}
