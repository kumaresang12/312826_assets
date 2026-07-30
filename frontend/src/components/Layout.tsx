import { useState, ReactNode } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { User } from "../types";

interface LayoutProps {
  children: ReactNode;
  title: string;
  user: User;
  onLogout: () => void;
}

export default function Layout({ children, title, user, onLogout }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar
        userRole={user.role}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <main
        className="main-content"
        style={{
          marginLeft: sidebarCollapsed
            ? "var(--sidebar-collapsed-width)"
            : "var(--sidebar-width)",
        }}
      >
        <Topbar title={title} user={user} onLogout={onLogout} />
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
