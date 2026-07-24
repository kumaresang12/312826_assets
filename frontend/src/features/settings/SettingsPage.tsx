import { NavLink, Routes, Route, Navigate } from "react-router-dom";
import { Settings, FolderTree, Clock, Users, Bell } from "lucide-react";
import { GeneralSettingsTab } from "./GeneralSettingsTab";
import { CategoriesTab } from "./CategoriesTab";
import { SLARulesTab } from "./SLARulesTab";
import { UsersTab } from "./UsersTab";
import { NotificationsTab } from "./NotificationsTab";
import "./SettingsPage.css";

const TABS = [
  { path: "general", label: "General", icon: Settings },
  { path: "categories", label: "Categories", icon: FolderTree },
  { path: "sla-rules", label: "SLA Rules", icon: Clock },
  { path: "users", label: "Users", icon: Users },
  { path: "notifications", label: "Notifications", icon: Bell },
];

export function SettingsPage() {
  return (
    <div className="settings-page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your application settings</p>
      </div>

      <div className="settings-layout">
        {/* Sidebar Navigation */}
        <nav className="settings-nav card">
          {TABS.map((tab) => (
            <NavLink
              key={tab.path}
              to={`/settings/${tab.path}`}
              className={({ isActive }) =>
                `settings-nav-link ${isActive ? "active" : ""}`
              }
            >
              <tab.icon size={18} />
              {tab.label}
            </NavLink>
          ))}
        </nav>

        {/* Content Area */}
        <div className="settings-content">
          <Routes>
            <Route index element={<Navigate to="general" replace />} />
            <Route path="general" element={<GeneralSettingsTab />} />
            <Route path="categories" element={<CategoriesTab />} />
            <Route path="sla-rules" element={<SLARulesTab />} />
            <Route path="users" element={<UsersTab />} />
            <Route path="notifications" element={<NotificationsTab />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
