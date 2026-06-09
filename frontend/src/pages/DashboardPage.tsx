import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const handleSendChat = async () => {
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: chatInput.slice(0, 50) });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat', e);
    } finally {
      setSending(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
    }
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, top: 720, right: -100, background: 'rgba(239, 227, 203, 0.15)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, top: -400, left: 400, background: 'rgba(239, 236, 229, 0.54)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, bottom: -200, left: -300, background: 'rgba(255, 213, 129, 0.10)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, top: 350, left: -400, background: 'rgba(239, 227, 203, 0.55)' }} />
        <div className="dashboard-bg-ellipse" style={{ width: 496, height: 496, top: -50, left: -400, background: 'rgba(123, 185, 190, 0.20)' }} />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <span className="dashboard-title">Reinvent </span>
          <span className="dashboard-subtitle">What's Next.</span>
        </div>
        <div className="dashboard-prompt-link">
          <span>Prompt Library</span>
          <div className="dashboard-prompt-link-arrow" />
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" style={{ filter: 'none' }} />
              <p className="dashboard-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>
        </div>
        <div className="dashboard-pagination">
          <div className="dashboard-pagination-dot active" />
          <div className="dashboard-pagination-dot" />
          <div className="dashboard-pagination-dot" />
        </div>
        <div className="dashboard-chat-input">
          <input
            type="text"
            className="dashboard-chat-placeholder"
            placeholder="Ask anything"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: 14, color: 'var(--color-accent)' }}
          />
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span>Agent</span>
                <img src="/icons/chevron-down.svg" alt="" style={{ width: 18, height: 18 }} />
              </div>
              <div className="dashboard-chat-dropdown">
                <span>Auto</span>
                <img src="/icons/chevron-down.svg" alt="" style={{ width: 18, height: 18 }} />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-btn">
                <img src="/icons/plus.svg" alt="plus" style={{ width: 20, height: 20 }} />
              </button>
              <button className="dashboard-chat-btn">
                <img src="/icons/microphone-01.svg" alt="microphone" style={{ width: 20, height: 20 }} />
              </button>
              <button className="dashboard-chat-btn" onClick={handleSendChat} disabled={sending}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M6 1V11M6 1L11 6M6 1L1 6" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <footer className="footer" style={{ position: 'absolute', bottom: 0, right: 24 }}>
        © 2026 Accenture. All rights reserved.
      </footer>
    </div>
  );
}