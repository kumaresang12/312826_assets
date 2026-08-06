import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface LayoutProps {
  children: ReactNode;
  userType: 'customer' | 'officer';
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  currentUser?: {
    name: string;
    email: string;
    role?: string;
  };
}

export function Layout({
  children,
  userType,
  title,
  subtitle,
  headerActions,
  currentUser,
}: LayoutProps) {
  return (
    <div className="app-layout">
      <Sidebar userType={userType} currentUser={currentUser} />
      <main className="main-content">
        <Header title={title} subtitle={subtitle} actions={headerActions} />
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
