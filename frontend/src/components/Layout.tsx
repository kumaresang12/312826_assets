import { ReactNode } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';
import { BASE } from '../api-client';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <main className="main-content">
        <div className="page-content">
          {children}
        </div>
        <Footer />
      </main>
      <button className="floating-chat-btn">
        <img src={`${BASE}/icons/stars-01.svg`} alt="AI Chat" width={28} height={28} />
      </button>
    </div>
  );
}
