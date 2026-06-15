import { useState } from 'react';
import { BASE } from '../api-client';
export default function DashboardPage() {
  const [activeCard] = useState(0);
  const cards = [
    { text: 'Identify the next best move for your', highlight: 'client and account' },
    { text: 'Surface', highlight: 'white-space and growth opportunities' },
    { text: 'Identify', highlight: 'next-wave reinvention opportunities', suffix: 'in client processes' },
  ];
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
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-text">
            <h1 className="dashboard-title">Reinvent </h1>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div style={{position:'relative',width:'100%'}}>
            <div className="dashboard-prompt-library">
              <span className="dashboard-prompt-library-text">Prompt Library</span>
              <div className="dashboard-prompt-library-arrow" />
            </div>
          </div>
          <div className="dashboard-cards">
            {cards.map((card, idx) => (
              <div key={idx} className="dashboard-card">
                <div className="dashboard-card-border" />
                <div className="dashboard-card-content">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="" className="dashboard-card-icon" style={{filter:'none'}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
                  <p className="dashboard-card-text">
                    {card.text} <strong>{card.highlight}</strong>{card.suffix ? ` ${card.suffix}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="dashboard-carousel-dots">
            <div className={`dashboard-carousel-dot${activeCard === 0 ? ' active' : ''}`} />
            <div className={`dashboard-carousel-dot${activeCard === 1 ? ' active' : ''}`} />
            <div className={`dashboard-carousel-dot${activeCard === 2 ? ' active' : ''}`} />
          </div>
          <div className="dashboard-chat-input">
            <span className="dashboard-chat-placeholder">Ask anything</span>
            <div className="dashboard-chat-controls">
              <div className="dashboard-chat-dropdown">
                <span>Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{width:18,height:18}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </div>
              <div className="dashboard-chat-dropdown">
                <span>Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{width:18,height:18}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{width:20,height:20}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </button>
              <button className="dashboard-chat-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" style={{width:20,height:20}} onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
              </button>
              <div className="dashboard-chat-arrow" />
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">© 2026 Accenture. All rights reserved.</div>
    </div>
  );
}