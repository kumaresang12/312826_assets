import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_projects, get_chats } from '../api-client';
import type { Project, Chat } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3 })
        ]);
        setProjects(projectsRes.items);
        setChats(chatsRes.items);
      } catch {
        // Silent fail for dashboard
      }
    };
    loadData();
  }, []);

  const handlePromptLibrary = () => {
    // Navigate to prompt library (placeholder)
  };

  const promptCards = [
    {
      title: 'Identify the',
      highlight: 'next best move',
      subtitle: 'for your client and account'
    },
    {
      title: 'Surface',
      highlight: 'white-space and growth opportunities',
      subtitle: ''
    },
    {
      title: 'Identify',
      highlight: 'next-wave reinvention opportunities',
      subtitle: 'in client processes'
    }
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-vector bg-vector-1" />
        <div className="bg-vector bg-vector-2" />
        <div className="bg-vector bg-vector-3" />
        <div className="bg-orb-container">
          <div className="bg-orb bg-orb-outer" />
          <div className="bg-orb bg-orb-inner" />
          <div className="bg-orb bg-orb-glow" />
          <div className="bg-orb-bubbles">
            <div className="bubble bubble-1" />
            <div className="bubble bubble-2" />
            <div className="bubble bubble-3" />
            <div className="bubble bubble-4" />
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="hero-title-row">
            <h1 className="hero-title">Reinvent</h1>
            <span className="hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <button className="prompt-library-btn" onClick={handlePromptLibrary}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" style={{ width: '14px', height: '14px' }} />
          </button>
        </div>

        <div className="prompt-cards">
          {promptCards.map((card, index) => (
            <div key={index} className="prompt-card">
              <div className="prompt-card-border" />
              <div className="prompt-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="prompt-card-icon" />
                <div className="prompt-card-text">
                  <span className="prompt-card-title">{card.title} </span>
                  <span className="prompt-card-highlight">{card.highlight}</span>
                  {card.subtitle && <span className="prompt-card-subtitle"> {card.subtitle}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="carousel-dots">
          <span className="dot active" />
          <span className="dot" />
          <span className="dot" />
        </div>

        <div className="ask-input-container">
          <div className="ask-input-wrapper">
            <input
              type="text"
              className="ask-input"
              placeholder="Ask anything"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="ask-input-controls">
              <div className="ask-dropdowns">
                <div className="ask-dropdown">
                  <span>{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: '18px', height: '18px' }} />
                </div>
                <div className="ask-dropdown">
                  <span>{autoMode}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: '18px', height: '18px' }} />
                </div>
              </div>
              <div className="ask-actions">
                <button className="ask-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="ask-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="ask-action-btn ask-submit-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Submit" style={{ width: '13px', height: '13px' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-footer">
        <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}