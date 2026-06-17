import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, upload_file } from '../api-client';
import { AGENT_CATEGORY_OPTIONS } from '../types';
import type { AgentCategory } from '../types';

interface AgentIdentityForm {
  name: string;
  description: string;
  category: AgentCategory | '';
  avatar_url: string;
}

const WIZARD_STEPS = [
  { label: 'Identity', path: '/agents/create' },
  { label: 'Instructions', path: '/agents/create/instructions' },
  { label: 'Intelligence', path: '/agents/create/intelligence' },
  { label: 'Knowledge', path: '/agents/create/knowledge' },
  { label: 'Test & Preview', path: '/agents/create/preview' },
  { label: 'Publish', path: '/agents/create/publish' }
];

const AVATAR_ICONS = [
  { id: 'robot', icon: `${BASE}/icons/agent-creation-2.svg` },
  { id: 'chat', icon: `${BASE}/icons/agent-creation-3.svg` },
  { id: 'heart', icon: `${BASE}/icons/agent-creation-4.svg` },
  { id: 'lightning', icon: `${BASE}/icons/agent-creation-5.svg` },
  { id: 'chart', icon: `${BASE}/icons/agent-creation-6.svg` },
  { id: 'star', icon: `${BASE}/icons/agent-creation-7.svg` }
];

export default function AgentCreateIdentityPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AgentCategory | ''>('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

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
    const wizardState = {
      identity: {
        name: name.trim(),
        description: description.trim(),
        category,
        avatar_url: avatarUrl || (selectedIcon ? AVATAR_ICONS.find(a => a.id === selectedIcon)?.icon : '')
      }
    };
    sessionStorage.setItem('agentCreationWizard', JSON.stringify(wizardState));
    navigate('/agents/create/instructions');
  };

  const handleCancel = () => {
    if (window.confirm('Discard changes?')) {
      sessionStorage.removeItem('agentCreationWizard');
      navigate('/marketplace');
    }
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

  const handleIconSelect = (iconId: string) => {
    setSelectedIcon(iconId);
    setAvatarUrl('');
  };

  const currentStep = 1;
  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);

  return (
    <Layout>
      <div className="wizard-content" style={{
        display: 'flex',
        minHeight: 'calc(100vh - var(--topbar-height))',
        background: 'var(--color-secondary)'
      }}>
        <div style={{
          width: '280px',
          minWidth: '280px',
          padding: 'var(--space-6)',
          borderRight: '1px solid var(--color-border)',
          background: 'rgba(255,255,255,0.98)'
        }}>
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <h2 style={{
              fontSize: 'var(--font-size-lg)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Create Agent</h2>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              marginBottom: 'var(--space-1)'
            }}>
              <div style={{
                flex: 1,
                height: '4px',
                background: 'var(--color-border)',
                borderRadius: '2px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${progressPercent}%`,
                  height: '100%',
                  background: 'var(--gradient-brand-90)',
                  borderRadius: '2px',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>
            <span style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-primary)'
            }}>{progressPercent}% completed</span>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            {WIZARD_STEPS.map((step, index) => {
              const stepNum = index + 1;
              const isActive = stepNum === currentStep;
              const isCompleted = stepNum < currentStep;
              return (
                <div key={step.label} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-3) var(--space-2)',
                  borderRadius: 'var(--radius-sm)',
                  background: isActive ? 'rgba(70,175,184,0.08)' : 'transparent',
                  cursor: isCompleted ? 'pointer' : 'default'
                }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: isActive ? '2px solid var(--color-warning)' : isCompleted ? '2px solid var(--color-info)' : '2px solid var(--color-border)',
                    background: isCompleted ? 'var(--color-info)' : 'transparent',
                    color: isCompleted ? 'white' : isActive ? 'var(--color-warning)' : 'var(--color-primary)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-medium)'
                  }}>
                    {isCompleted ? '✓' : ''}
                  </div>
                  <span style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: isActive ? 'var(--font-weight-medium)' : 'var(--font-weight-regular)',
                    color: isActive ? 'var(--color-accent)' : 'var(--color-primary)'
                  }}>{step.label}</span>
                </div>
              );
            })}
          </nav>
        </div>
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: 'var(--space-8)',
          maxWidth: '800px'
        }}>
          <div className="wizard-header" style={{ marginBottom: 'var(--space-8)' }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)'
            }}>Create Your Agent Identity</h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              lineHeight: '1.5'
            }}>Start with the basics - what to call this agent and how to identify it across your workspace</p>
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
          <div className="wizard-form" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-6)',
            flex: 1
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <label style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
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
                  fontSize: 'var(--font-size-md)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  color: 'var(--color-accent)',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-warning)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', position: 'relative' }}>
                <label style={{
                  fontSize: 'var(--font-size-md)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)'
                }}>
                  Agent Description
                </label>
                <div
                  style={{ position: 'relative', display: 'inline-flex' }}
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                >
                  <img
                    src={`${BASE}/icons/info-circle.svg`}
                    alt="Info"
                    style={{ width: '16px', height: '16px', cursor: 'help', opacity: 0.6 }}
                  />
                  {showTooltip && (
                    <div style={{
                      position: 'absolute',
                      top: '24px',
                      left: '0',
                      background: 'var(--color-accent)',
                      color: 'white',
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-sm)',
                      whiteSpace: 'nowrap',
                      zIndex: 100,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                    }}>
                      This helps users understand your agent's purpose
                    </div>
                  )}
                </div>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your agent does..."
                rows={4}
                style={{
                  width: '100%',
                  padding: 'var(--space-3) var(--space-4)',
                  fontSize: 'var(--font-size-md)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  color: 'var(--color-accent)',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-warning)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <label style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
              }}>
                Category <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AgentCategory)}
                style={{
                  width: '100%',
                  padding: 'var(--space-3) var(--space-4)',
                  fontSize: 'var(--font-size-md)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary)',
                  color: category ? 'var(--color-accent)' : 'var(--color-primary)',
                  outline: 'none',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-warning)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--color-border)'}
              >
                <option value="">Select a category</option>
                {AGENT_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <label style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
              }}>
                Select Agent Icon
              </label>
              <div style={{
                display: 'flex',
                gap: 'var(--space-3)',
                flexWrap: 'wrap'
              }}>
                {AVATAR_ICONS.map((avatar) => (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => handleIconSelect(avatar.id)}
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: 'var(--radius-sm)',
                      border: selectedIcon === avatar.id ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                      background: selectedIcon === avatar.id ? 'rgba(70,175,184,0.08)' : 'var(--color-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <img
                      src={avatar.icon}
                      alt={avatar.id}
                      style={{ width: '28px', height: '28px' }}
                    />
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>or</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: 'var(--color-accent)',
                    background: 'transparent',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    opacity: uploading ? 0.6 : 1,
                    transition: 'all 0.2s'
                  }}
                >
                  {uploading ? 'Uploading...' : 'Upload custom avatar'}
                </button>
                {avatarUrl && (
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    border: '2px solid var(--color-warning)'
                  }}>
                    <img
                      src={avatarUrl}
                      alt="Custom avatar"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="wizard-actions" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 'var(--space-8)',
            paddingTop: 'var(--space-6)',
            borderTop: '1px solid var(--color-border)'
          }}>
            <button
              type="button"
              onClick={handleCancel}
              style={{
                padding: 'var(--space-3) var(--space-6)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-primary)',
                background: 'transparent',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handleNext}
              style={{
                padding: 'var(--space-3) var(--space-8)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'white',
                background: 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                minWidth: '120px'
              }}
            >
              Next
            </button>
          </div>
        </div>
        <div style={{
          width: '320px',
          minWidth: '320px',
          padding: 'var(--space-6)',
          borderLeft: '1px solid var(--color-border)',
          background: 'rgba(255,255,255,0.98)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)'
          }}>
            <span style={{
              fontSize: 'var(--font-size-md)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-accent)'
            }}>Chat</span>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button style={{
                width: '24px',
                height: '24px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <img src={`${BASE}/icons/clock.svg`} alt="History" style={{ width: '16px', height: '16px' }} />
              </button>
              <button style={{
                width: '24px',
                height: '24px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Collapse" style={{ width: '16px', height: '16px', transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)'
          }}>
            <div style={{
              background: 'var(--color-input-bg)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-4)'
            }}>
              <p style={{
                fontSize: 'var(--font-size-md)',
                color: 'var(--color-accent)',
                lineHeight: '1.5'
              }}>
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-3)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-primary)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                  <span>2s</span>
                </div>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
                <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
                  <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: '14px', height: '14px', opacity: 0.6 }} />
                </button>
              </div>
            </div>
          </div>
          <div style={{
            marginTop: 'auto',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--color-border)'
          }}>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
              padding: 'var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-secondary)'
            }}>
              <input
                type="text"
                placeholder="Type here"
                style={{
                  border: 'none',
                  outline: 'none',
                  fontSize: 'var(--font-size-md)',
                  color: 'var(--color-accent)',
                  background: 'transparent',
                  width: '100%'
                }}
              />
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-input-bg)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>
                    Agent
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '12px', height: '12px' }} />
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-input-bg)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)'
                  }}>
                    Auto
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '12px', height: '12px' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '1px solid var(--color-border)',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: '14px', height: '14px' }} />
                  </button>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: '1px solid var(--color-border)',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" style={{ width: '14px', height: '14px' }} />
                  </button>
                  <button style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--color-accent)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={`${BASE}/icons/arrow-3-2.svg`} alt="Send" style={{ width: '14px', height: '14px', filter: 'brightness(10)' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}