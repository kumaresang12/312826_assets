import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_chats, get_projects, create_chat } from '../api-client';
import type { ChatResponse, ProjectResponse } from '../types';

export default function AIStartersPage() {
  const navigate = useNavigate();
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [agentType, setAgentType] = useState('Agent');
  const [autoType, setAutoType] = useState('Auto');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [chatsRes, projectsRes] = await Promise.all([
          get_chats({ page_size: 10 }),
          get_projects({ page_size: 10 })
        ]);
        setRecentChats(chatsRes.items.slice(0, 4));
        setProjects(projectsRes.items.slice(0, 3));
      } catch (e) {
        console.error('Failed to load data:', e);
      }
    };
    loadData();
  }, []);

  const handleStartChat = async () => {
    if (!chatInput.trim()) return;
    setLoading(true);
    try {
      const chat = await create_chat({ initial_message: chatInput });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleStartChat();
    }
  };

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-vector bg-vector-1"></div>
        <div className="bg-vector bg-vector-2"></div>
        <div className="bg-vector bg-vector-3"></div>
        <div className="bg-bubble-group">
          <div className="bg-bubble bg-bubble-1"></div>
          <div className="bg-bubble bg-bubble-2"></div>
          <div className="bg-bubble bg-bubble-3"></div>
          <div className="bg-bubble bg-bubble-4"></div>
          <div className="bg-bubble bg-bubble-ring-1"></div>
          <div className="bg-bubble bg-bubble-ring-2"></div>
          <div className="bg-bubble bg-bubble-dot"></div>
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-hero">
          <div className="hero-title-row">
            <span className="hero-title">Reinvent </span>
            <span className="hero-subtitle">What's Next.</span>
          </div>
          <div className="prompt-library-link" onClick={() => navigate('/marketplace')}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: '14px', height: '14px' }} />
          </div>
        </div>
        <div className="ai-starters-cards">
          <div className="ai-starter-card">
            <div className="ai-starter-card-border"></div>
            <div className="ai-starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starter-icon" />
              <p className="ai-starter-text">
                Identify the <span className="text-bold">next best move</span> for your client and account
              </p>
            </div>
          </div>
          <div className="ai-starter-card">
            <div className="ai-starter-card-border"></div>
            <div className="ai-starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starter-icon" />
              <p className="ai-starter-text">
                Surface <span className="text-bold">white-space and growth opportunities</span>
              </p>
            </div>
          </div>
          <div className="ai-starter-card">
            <div className="ai-starter-card-border"></div>
            <div className="ai-starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starter-icon" />
              <p className="ai-starter-text">
                Identify <span className="text-bold">next-wave reinvention opportunities</span> in client processes
              </p>
            </div>
          </div>
        </div>
        <div className="carousel-dots">
          <div className="carousel-dot active"></div>
          <div className="carousel-dot"></div>
          <div className="carousel-dot"></div>
        </div>
        <div className="chat-input-container">
          <div className="chat-input-box">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask anything"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <div className="chat-input-controls">
              <div className="chat-dropdowns">
                <div className="chat-dropdown">
                  <span>{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '18px', height: '18px' }} />
                </div>
                <div className="chat-dropdown">
                  <span>{autoType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '18px', height: '18px' }} />
                </div>
              </div>
              <div className="chat-action-buttons">
                <button className="chat-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="chat-action-btn send-btn" onClick={handleStartChat} disabled={loading || !chatInput.trim()}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: '13px', height: '13px', transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="ai-starters-footer">
        <span>© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}