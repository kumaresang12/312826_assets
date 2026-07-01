import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className="app-layout">
      <header className="topbar">
        <div className="topbar-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="topbar-logo-icon" />
          <span className="topbar-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-action-btn" title="Search">
            <svg className="topbar-action-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M17.5 17.5L13.875 13.875M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="topbar-action-btn" title="Theme">
            <svg className="topbar-action-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18.3333 10.5498C18.1417 12.3711 17.3734 14.0785 16.1459 15.4334C14.9184 16.7884 13.2944 17.7212 11.5028 18.0906C9.71115 18.46 7.84814 18.2464 6.18835 17.4808C4.52855 16.7152 3.16017 15.4395 2.28119 13.8371C1.40221 12.2348 1.05893 10.3906 1.30312 8.57644C1.54731 6.76229 2.36576 5.07445 3.63761 3.75297C4.90947 2.4315 6.56692 1.54699 8.37108 1.23088C10.1752 0.914761 12.0301 1.18367 13.6666 1.99983C12.2586 3.05927 11.2736 4.58605 10.8854 6.30236C10.4972 8.01867 10.7301 9.81613 11.5427 11.3811C12.3554 12.946 13.6983 14.1865 15.3265 14.8712C16.9548 15.5559 18.7665 15.6424 20.4524 15.1151" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="topbar-action-btn" title="Notifications">
            <svg className="topbar-action-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M7.79508 17.5C8.38244 18.0187 9.15498 18.3333 10.0001 18.3333C10.8452 18.3333 11.6177 18.0187 12.2051 17.5M15.0001 6.66667C15.0001 5.34058 14.4733 4.06881 13.5356 3.13113C12.5979 2.19345 11.3262 1.66667 10.0001 1.66667C8.67399 1.66667 7.40222 2.19345 6.46454 3.13113C5.52686 4.06881 5.00008 5.34058 5.00008 6.66667C5.00008 9.2419 4.35047 11.0051 3.62456 12.1713C3.0129 13.1561 2.70707 13.6485 2.71805 13.7844C2.73017 13.9355 2.76245 13.9944 2.88489 14.0847C2.99488 14.1667 3.49271 14.1667 4.48836 14.1667H15.5118C16.5074 14.1667 17.0053 14.1667 17.1153 14.0847C17.2377 13.9944 17.27 13.9355 17.2821 13.7844C17.2931 13.6485 16.9872 13.1561 16.3756 12.1713C15.6497 11.0051 15.0001 9.2419 15.0001 6.66667Z" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-star-container">
          <svg className="sidebar-icon" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M11 1V4.66667M11 17.3333V21M21 11H17.3333M4.66667 11H1M18.0711 18.0711L15.4853 15.4853M6.51472 6.51472L3.92893 3.92893M3.92893 18.0711L6.51472 15.4853M15.4853 6.51472L18.0711 3.92893" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <nav className="sidebar-menu">
          <svg className="sidebar-icon" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={() => navigate('/help')} style={{ cursor: 'pointer' }}>
            <path d="M7.33333 16.5V11M11 16.5V7.33333M14.6667 16.5V12.8333M7.7 21H14.3C15.8802 21 16.6703 21 17.2715 20.6955C17.7965 20.4285 18.2285 19.9965 18.4955 19.4715C18.8 18.8703 18.8 18.0802 18.8 16.5V5.5C18.8 3.91984 18.8 3.12976 18.4955 2.52855C18.2285 2.00355 17.7965 1.57155 17.2715 1.30455C16.6703 1 15.8802 1 14.3 1H7.7C6.11984 1 5.32976 1 4.72855 1.30455C4.20355 1.57155 3.77155 2.00355 3.50455 2.52855C3.2 3.12976 3.2 3.91984 3.2 5.5V16.5C3.2 18.0802 3.2 18.8703 3.50455 19.4715C3.77155 19.9965 4.20355 20.4285 4.72855 20.6955C5.32976 21 6.11984 21 7.7 21Z" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <svg className="sidebar-icon" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7.33333 11L9.16667 12.8333L14.6667 7.33333M7.7 21H14.3C15.8802 21 16.6703 21 17.2715 20.6955C17.7965 20.4285 18.2285 19.9965 18.4955 19.4715C18.8 18.8703 18.8 18.0802 18.8 16.5V5.5C18.8 3.91984 18.8 3.12976 18.4955 2.52855C18.2285 2.00355 17.7965 1.57155 17.2715 1.30455C16.6703 1 15.8802 1 14.3 1H7.7C6.11984 1 5.32976 1 4.72855 1.30455C4.20355 1.57155 3.77155 2.00355 3.50455 2.52855C3.2 3.12976 3.2 3.91984 3.2 5.5V16.5C3.2 18.0802 3.2 18.8703 3.50455 19.4715C3.77155 19.9965 4.20355 20.4285 4.72855 20.6955C5.32976 21 6.11984 21 7.7 21Z" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <svg className="sidebar-icon" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7.33333 1H5.5C3.01472 1 1 3.01472 1 5.5V7.33333M7.33333 21H5.5C3.01472 21 1 18.9853 1 16.5V14.6667M21 14.6667V16.5C21 18.9853 18.9853 21 16.5 21H14.6667M21 7.33333V5.5C21 3.01472 18.9853 1 16.5 1H14.6667" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <svg className="sidebar-icon" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18.3333 9.16667V5.86667C18.3333 4.74657 18.3333 4.18651 18.1152 3.75871C17.9235 3.38237 17.6176 3.07649 17.2413 2.88482C16.8135 2.66667 16.2534 2.66667 15.1333 2.66667H6.86667C5.74657 2.66667 5.18651 2.66667 4.75871 2.88482C4.38237 3.07649 4.07649 3.38237 3.88482 3.75871C3.66667 4.18651 3.66667 4.74657 3.66667 5.86667V14.1333C3.66667 15.2534 3.66667 15.8135 3.88482 16.2413C4.07649 16.6176 4.38237 16.9235 4.75871 17.1152C5.18651 17.3333 5.74657 17.3333 6.86667 17.3333H12.8333M11 8.25H7.33333M9.16667 11.9167H7.33333M14.6667 4.58333H7.33333M15.5833 19.1667V14.5833M13.2917 16.875H17.875" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <svg className={`sidebar-icon ${isActive('/help') ? 'active' : ''}`} viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={() => navigate('/help')} style={{ cursor: 'pointer' }}>
            <path d="M5.5 14.6667V7.33333C5.5 5.03215 5.5 3.88155 6.19078 3.19078C6.88155 2.5 8.03215 2.5 10.3333 2.5H11.6667C13.9679 2.5 15.1185 2.5 15.8092 3.19078C16.5 3.88155 16.5 5.03215 16.5 7.33333V14.6667C16.5 16.9679 16.5 18.1185 15.8092 18.8092C15.1185 19.5 13.9679 19.5 11.6667 19.5H10.3333C8.03215 19.5 6.88155 19.5 6.19078 18.8092C5.5 18.1185 5.5 16.9679 5.5 14.6667Z" stroke="#75787A" strokeWidth="1.5"/>
            <path d="M9.16667 6.41667H12.8333M9.16667 9.16667H12.8333" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-avatar">
            <span className="sidebar-avatar-status"></span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}