/**
 * Layout component with sidebar navigation
 */
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Users,
  CreditCard,
  Shield,
  CheckSquare,
  DollarSign,
  BarChart3,
  Settings,
  Calculator,
  Building2,
} from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", path: "/", icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    title: "Loan Management",
    items: [
      { label: "Applications", path: "/applications", icon: <FileText size={20} /> },
      { label: "Active Loans", path: "/loans", icon: <CreditCard size={20} /> },
      { label: "Customers", path: "/customers", icon: <Users size={20} /> },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Risk Assessment", path: "/risk", icon: <Shield size={20} /> },
      { label: "Approvals", path: "/approvals", icon: <CheckSquare size={20} /> },
      { label: "Payments", path: "/payments", icon: <DollarSign size={20} /> },
    ],
  },
  {
    title: "Tools & Reports",
    items: [
      { label: "EMI Calculator", path: "/calculator", icon: <Calculator size={20} /> },
      { label: "Reports", path: "/reports", icon: <BarChart3 size={20} /> },
      { label: "Loan Products", path: "/products", icon: <Building2 size={20} /> },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings", path: "/settings", icon: <Settings size={20} /> },
    ],
  },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Building2 size={20} color="white" />
            </div>
            <span>LoanHub</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navSections.map((section) => (
            <div key={section.title} className="nav-section">
              <div className="nav-section-title">{section.title}</div>
              {section.items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? "active" : ""}`}
                >
                  <span className="nav-link-icon">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
