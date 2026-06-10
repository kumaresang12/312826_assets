import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    try {
      const chat = await create_chat({ title: chatInput.slice(0, 50) });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  const handleCardClick = async (prompt: string) => {
    try {
      const chat = await create_chat({ title: prompt.slice(0, 50) });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-hero-visual">
        <div className="hero-visual-ring" />
        <div className="hero-visual-ring-inner" />
        <div className="hero-visual-blob-1" />
        <div className="hero-visual-blob-2" />
        <div className="hero-visual-blob-3" />
        <div className="hero-bubbles">
          <div className="hero-bubble hero-bubble-1" />
          <div className="hero-bubble hero-bubble-2" />
          <div className="hero-bubble hero-bubble-3" />
          <div className="hero-bubble hero-bubble-4" />
          <div className="hero-bubble hero-bubble-ring-1" />
          <div className="hero-bubble hero-bubble-ring-2" />
          <div className="hero-bubble hero-bubble-dot" />
        </div>
        <div className="hero-sparkle" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <span className="dashboard-hero-title-main">Reinvent </span>
            <span className="dashboard-hero-subtitle">WHAT'S NEXT.</span>
          </div>
        </div>
        <div className="dashboard-prompt-link">
          <span className="dashboard-prompt-link-text">Prompt Library</span>
          <img src={`${import.meta.env.BASE_URL}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-link-arrow" />
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card" onClick={() => handleCardClick('Identify the next best move for your client and account')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <div className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Surface white-space and growth opportunities')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <div className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('Identify next-wave reinvention opportunities in client processes')}>
            <div className="dashboard-card-border" />
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <div className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </div>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-input-text">Ask anything</div>
          <div className="dashboard-chat-input-bottom">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-dropdown-icon" />
              </div>
              <div className="dashboard-chat-dropdown" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-dropdown-icon" />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <div className="dashboard-chat-action-btn">
                <img src={`${import.meta.env.BASE_URL}/icons/plus.svg`} alt="plus" />
              </div>
              <div className="dashboard-chat-action-btn">
                <img src={`${import.meta.env.BASE_URL}/icons/microphone-01.svg`} alt="microphone" />
              </div>
              <div className="dashboard-chat-action-btn send" onClick={handleSendMessage}>
                <img src={`${import.meta.env.BASE_URL}/icons/arrow-3.svg`} alt="send" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">
        © 2026 Accenture. All rights reserved.
      </div>
    </div>
  );
}