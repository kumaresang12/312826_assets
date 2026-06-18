import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { upload_file, BASE } from '../api-client';
import type { AgentCategory } from '../types';
import { AGENT_CATEGORY_OPTIONS } from '../types';

interface AgentIdentityState {
  name: string;
  description: string;
  category: AgentCategory | '';
  avatarUrl: string | null;
}

const WIZARD_STEPS = [
  { label: 'Identity', active: true },
  { label: 'Instructions', active: false },
  { label: 'Intelligence', active: false },
  { label: 'Knowledge', active: false },
  { label: 'Test & Preview', active: false },
  { label: 'Publish', active: false },
];

const ICON_OPTIONS = [
  { id: 'robot', icon: `${BASE}/icons/agent-creation-2.svg`, color: '#FFD581' },
  { id: 'chat', icon: `${BASE}/icons/agent-creation-3.svg`, color: '#FF6B6B' },
  { id: 'heart', icon: `${BASE}/icons/agent-creation-4.svg`, color: '#FFB4B4' },
  { id: 'bolt', icon: `${BASE}/icons/agent-creation-5.svg`, color: '#C4B5FD' },
  { id: 'chart', icon: `${BASE}/icons/agent-creation-6.svg`, color: '#FFD581' },
  { id: 'star', icon: `${BASE}/icons/agent-creation-7.svg`, color: '#FCD34D' },
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AgentCategory | ''>('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  const validateForm = (): boolean => {
    if (!name.trim()) {
      setError('Agent name is required');
      return false;
    }
    if (!category) {
      setError('Please select a category');
      return false;
    }
    setError(null);
    return true;
  };

  const handleNext = () => {
    if (!validateForm()) return;
    const wizardState: AgentIdentityState = {
      name: name.trim(),
      description: description.trim(),
      category,
      avatarUrl: avatarUrl || (selectedIcon ? ICON_OPTIONS.find(i => i.id === selectedIcon)?.icon || null : null),
    };
    sessionStorage.setItem('agentWizardIdentity', JSON.stringify(wizardState));
    navigate('/agents/create/instructions');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const response = await upload_file(file, 'avatar');
      setAvatarUrl(response.url);
      setSelectedIcon(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleIconSelect = (iconId: string) => {
    setSelectedIcon(iconId);
    setAvatarUrl(null);
  };

  return (
    <Layout>
      <div className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/stars-01-1.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>REINVENTION</span>.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/moon-01-1.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01-1.svg`} alt="notifications" className="topbar-icon" />
            <div className="notification-badge" />
          </button>
        </div>
      </div>
      <div className="page-content" style={{ padding: 0, display: 'flex', background: '#FAFBFC' }}>
        <div style={{ 
          width: 260, 
          minWidth: 260, 
          background: 'var(--color-secondary)', 
          borderRight: '1px solid var(--color-border)',
          padding: 'var(--space-6) var(--space-4)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
            <span style={{ fontSize: 'var(--font-heading-sm)', fontWeight: 600, color: 'var(--color-accent)' }}>Create Agent</span>
            <button 
              onClick={handleClose}
              style={{ 
                background: 'none', 
                border: 'none', 
                cursor: 'pointer',
                fontSize: 18,
                color: 'var(--color-primary)',
                padding: 4
              }}
            >
              ×
            </button>
          </div>
          <div style={{ 
            height: 4, 
            background: 'var(--color-border)', 
            borderRadius: 2, 
            marginBottom: 'var(--space-2)',
            overflow: 'hidden'
          }}>
            <div style={{ 
              width: '5%', 
              height: '100%', 
              background: 'linear-gradient(90deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              borderRadius: 2
            }} />
          </div>
          <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)', marginBottom: 'var(--space-6)' }}>5% completed</span>
          <div className="wizard-progress" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            {WIZARD_STEPS.map((step, idx) => (
              <div 
                key={step.label}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 'var(--space-3)',
                  padding: 'var(--space-2) var(--space-1)',
                  borderRadius: 'var(--radius-sm)',
                  background: idx === 0 ? 'rgba(70, 175, 184, 0.08)' : 'transparent'
                }}
              >
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  border: idx === 0 ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                  background: idx === 0 ? 'transparent' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {idx === 0 && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-warning)' }} />}
                </div>
                <span style={{ 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: idx === 0 ? 500 : 400,
                  color: idx === 0 ? 'var(--color-accent)' : 'var(--color-primary)'
                }}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <div className="wizard-content" style={{ 
            flex: 1,
            padding: 'var(--space-8) var(--space-10)',
            overflowY: 'auto',
            maxWidth: 720
          }}>
            <div className="wizard-header" style={{ marginBottom: 'var(--space-6)' }}>
              <h1 style={{ 
                fontSize: 'var(--font-heading-lg)', 
                fontWeight: 600, 
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-2)'
              }}>
                Create Your Agent Identity
              </h1>
              <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', lineHeight: 1.5 }}>
                Start with the basics - what to call this agent and how to identify it across your workspace
              </p>
            </div>
            {error && (
              <div className="error-banner" role="alert" style={{
                padding: 'var(--space-3) var(--space-4)',
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderRadius: '6px',
                color: '#DC2626',
                marginBottom: 'var(--space-4)'
              }}>
                {error}
              </div>
            )}
            <div className="wizard-form" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)'
                }}>
                  Agent Name <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Research Assistant, Data Analyst..."
                  style={{
                    width: '100%',
                    padding: 'var(--space-3) var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-accent)',
                    background: 'var(--color-secondary)',
                    outline: 'none'
                  }}
                />
              </div>
              <div style={{ position: 'relative' }}>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)'
                }}>
                  Agent Description
                  <button
                    type="button"
                    onMouseEnter={() => setTooltipVisible(true)}
                    onMouseLeave={() => setTooltipVisible(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 14, height: 14 }} />
                  </button>
                  {tooltipVisible && (
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 140,
                      background: 'var(--color-secondary)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 'var(--space-2) var(--space-3)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)',
                      boxShadow: '0px 4px 12px rgba(0,0,0,0.1)',
                      whiteSpace: 'nowrap',
                      zIndex: 10
                    }}>
                      This helps users understand your agent's purpose
                    </div>
                  )}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what your agent does..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: 'var(--space-3) var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-accent)',
                    background: 'var(--color-secondary)',
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-2)'
                }}>
                  Category <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AgentCategory)}
                  style={{
                    width: '100%',
                    padding: 'var(--space-3) var(--space-4)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-caption)',
                    color: category ? 'var(--color-accent)' : 'var(--color-primary)',
                    background: 'var(--color-secondary)',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select a category</option>
                  {AGENT_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ 
                  display: 'block', 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-3)'
                }}>
                  Select Agent Icon
                </label>
                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  {ICON_OPTIONS.map((iconOpt) => (
                    <button
                      key={iconOpt.id}
                      type="button"
                      onClick={() => handleIconSelect(iconOpt.id)}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 'var(--radius-md)',
                        border: selectedIcon === iconOpt.id ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                        background: 'var(--color-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'border-color 0.15s ease'
                      }}
                    >
                      <img src={iconOpt.icon} alt={iconOpt.id} style={{ width: 28, height: 28 }} />
                    </button>
                  ))}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  style={{ display: 'none' }}
                />
                {avatarUrl && (
                  <div style={{ marginTop: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <img src={avatarUrl} alt="uploaded avatar" style={{ width: 40, height: 40, borderRadius: 'var(--radius-sm)', objectFit: 'cover' }} />
                    <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-info)' }}>Avatar uploaded</span>
                  </div>
                )}
              </div>
            </div>
            <div className="wizard-footer" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginTop: 'var(--space-10)',
              paddingTop: 'var(--space-6)',
              borderTop: '1px solid var(--color-border)'
            }}>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  padding: 'var(--space-3) var(--space-6)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-accent)',
                  cursor: 'pointer'
                }}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={uploading}
                style={{
                  padding: 'var(--space-3) var(--space-8)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-info) 100%)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-secondary)',
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  opacity: uploading ? 0.7 : 1
                }}
              >
                {uploading ? 'Uploading...' : 'Next'}
              </button>
            </div>
          </div>
          <div style={{ 
            width: 340, 
            minWidth: 340,
            background: 'var(--color-secondary)',
            borderLeft: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              padding: 'var(--space-4) var(--space-4)',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <span style={{ fontSize: 'var(--font-caption)', fontWeight: 500, color: 'var(--color-accent)' }}>Chat</span>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                  <img src={`${BASE}/icons/clock.svg`} alt="history" style={{ width: 16, height: 16 }} />
                </button>
                <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                  <img src={`${BASE}/icons/arrow-3-2.svg`} alt="expand" style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
            <div style={{ flex: 1, padding: 'var(--space-4)', overflowY: 'auto' }}>
              <div style={{ 
                background: 'var(--color-light)', 
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-4)',
                marginBottom: 'var(--space-4)'
              }}>
                <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-accent)', lineHeight: 1.5 }}>
                  Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 12, height: 12, opacity: 0.5 }} />
                    <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)' }}>2s</span>
                  </div>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/thumbs-up.svg`} alt="like" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <img src={`${BASE}/icons/thumbs-down.svg`} alt="dislike" style={{ width: 14, height: 14, opacity: 0.5 }} />
                  </button>
                </div>
              </div>
            </div>
            <div style={{ 
              padding: 'var(--space-4)',
              borderTop: '1px solid var(--color-border)'
            }}>
              <div style={{ 
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-3)'
              }}>
                <input
                  type="text"
                  placeholder="Type here"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-accent)',
                    background: 'transparent',
                    marginBottom: 'var(--space-3)'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 'var(--space-1)',
                      padding: '4px 8px',
                      background: 'var(--color-light)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)',
                      cursor: 'pointer'
                    }}>
                      Agent
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 12, height: 12 }} />
                    </button>
                    <button style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 'var(--space-1)',
                      padding: '4px 8px',
                      background: 'var(--color-light)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-overline)',
                      color: 'var(--color-primary)',
                      cursor: 'pointer'
                    }}>
                      Auto
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 12, height: 12 }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: '1px solid var(--color-border)',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 14, height: 14 }} />
                    </button>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: '1px solid var(--color-border)',
                      background: 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="voice" style={{ width: 14, height: 14 }} />
                    </button>
                    <button style={{ 
                      width: 28, 
                      height: 28, 
                      borderRadius: '50%',
                      border: 'none',
                      background: 'var(--color-light)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img src={`${BASE}/icons/arrow-3-2.svg`} alt="send" style={{ width: 14, height: 14, transform: 'rotate(-90deg)' }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}