import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_connectors, upload_file } from '../api-client';
import type { ConnectorResponse, FileResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', path: '/agents/create' },
  { label: 'Instructions', path: '/agents/create/instructions' },
  { label: 'Intelligence', path: '/agents/create/intelligence' },
  { label: 'Knowledge', path: '/agents/create/knowledge' },
  { label: 'Test & Preview', path: '/agents/create/preview' },
  { label: 'Publish', path: '/agents/create/publish' }
];

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [connectors, setConnectors] = useState<ConnectorResponse[]>([]);
  const [selectedConnectorIds, setSelectedConnectorIds] = useState<string[]>([]);
  const [knowledgeFiles, setKnowledgeFiles] = useState<FileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const fetchConnectors = async () => {
      try {
        const response = await get_connectors();
        setConnectors(response.items);
        const saved = sessionStorage.getItem('agentCreationWizard');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.knowledge) {
            if (parsed.knowledge.connector_ids) setSelectedConnectorIds(parsed.knowledge.connector_ids);
            if (parsed.knowledge.files) setKnowledgeFiles(parsed.knowledge.files);
          }
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchConnectors();
  }, []);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    try {
      const uploadPromises = Array.from(files).map(file => upload_file(file, 'knowledge'));
      const uploadedFiles = await Promise.all(uploadPromises);
      setKnowledgeFiles(prev => [...prev, ...uploadedFiles]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setKnowledgeFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const handleConnectorToggle = (connectorId: string) => {
    setSelectedConnectorIds(prev =>
      prev.includes(connectorId)
        ? prev.filter(id => id !== connectorId)
        : [...prev, connectorId]
    );
  };

  const handleBack = () => {
    navigate('/agents/create/intelligence');
  };

  const handleNext = () => {
    const saved = sessionStorage.getItem('agentCreationWizard');
    const existing = saved ? JSON.parse(saved) : {};
    const wizardState = {
      ...existing,
      knowledge: {
        connector_ids: selectedConnectorIds,
        files: knowledgeFiles
      }
    };
    sessionStorage.setItem('agentCreationWizard', JSON.stringify(wizardState));
    navigate('/agents/create/preview');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDropzoneClick = () => {
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const currentStep = 4;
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
                }} onClick={() => isCompleted && navigate(step.path)}>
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
            }}>Connect knowledge</h1>
            <p style={{
              fontSize: 'var(--font-size-md)',
              color: 'var(--color-primary)',
              lineHeight: '1.5'
            }}>Upload files to make your agent smarter.</p>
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
            <div className="knowledge-section" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <label style={{
                fontSize: 'var(--font-size-md)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-accent)'
              }}>Upload Agent Knowledge Base</label>
              <div
                className="file-dropzone"
                onClick={handleDropzoneClick}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                  border: `2px dashed ${isDragging ? 'var(--color-warning)' : 'var(--color-border)'}`,
                  borderRadius: 'var(--radius-sm)',
                  padding: 'var(--space-12) var(--space-8)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isDragging ? 'rgba(70,175,184,0.05)' : 'var(--color-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.csv,.txt"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  style={{ display: 'none' }}
                />
                {isUploading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      border: '3px solid var(--color-border)',
                      borderTopColor: 'var(--color-warning)',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }} />
                    <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)' }}>Uploading...</span>
                  </div>
                ) : (
                  <>
                    <img
                      src={`${BASE}/icons/arrow-3-2.svg`}
                      alt="Upload"
                      style={{
                        width: '24px',
                        height: '24px',
                        marginBottom: 'var(--space-3)',
                        opacity: 0.6,
                        transform: 'rotate(180deg)'
                      }}
                    />
                    <span style={{
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)'
                    }}>Drop files here or click to upload</span>
                    <span style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-primary)'
                    }}>Supports: PDF, DOCX, CSV, TXT</span>
                  </>
                )}
              </div>
              {knowledgeFiles.length > 0 && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  marginTop: 'var(--space-2)'
                }}>
                  {knowledgeFiles.map((file) => (
                    <div key={file.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      background: 'var(--color-input-bg)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-border)'
                    }}>
                      <img
                        src={`${BASE}/icons/clipboard-check.svg`}
                        alt="File"
                        style={{ width: '18px', height: '18px', opacity: 0.6 }}
                      />
                      <span style={{
                        flex: 1,
                        fontSize: 'var(--font-size-md)',
                        color: 'var(--color-accent)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>{file.filename}</span>
                      <span style={{
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-primary)'
                      }}>{formatFileSize(file.size)}</span>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleRemoveFile(file.id); }}
                        style={{
                          width: '28px',
                          height: '28px',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '4px'
                        }}
                      >
                        <span style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-primary)', lineHeight: 1 }}>×</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {!isLoading && connectors.length > 0 && (
              <div className="connectors-section" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <label style={{
                  fontSize: 'var(--font-size-md)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-accent)'
                }}>Connect Data Sources</label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: 'var(--space-3)'
                }}>
                  {connectors.map((connector) => {
                    const isSelected = selectedConnectorIds.includes(connector.id);
                    return (
                      <div
                        key={connector.id}
                        className="connector-item"
                        onClick={() => handleConnectorToggle(connector.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-4)',
                          background: isSelected ? 'rgba(70,175,184,0.08)' : 'var(--color-secondary)',
                          border: isSelected ? '1px solid var(--color-warning)' : '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '4px',
                          border: isSelected ? '2px solid var(--color-warning)' : '2px solid var(--color-border)',
                          background: isSelected ? 'var(--color-warning)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {isSelected && (
                            <img
                              src={`${BASE}/icons/check.svg`}
                              alt="Selected"
                              style={{ width: '12px', height: '12px', filter: 'brightness(10)' }}
                            />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 'var(--font-size-md)',
                            fontWeight: 'var(--font-weight-medium)',
                            color: 'var(--color-accent)',
                            marginBottom: '2px'
                          }}>{connector.name}</div>
                          <div style={{
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--color-primary)'
                          }}>{connector.type}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {isLoading && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div style={{ width: '150px', height: '20px', background: 'var(--color-border)', borderRadius: '4px' }} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-3)' }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{
                      height: '72px',
                      background: 'var(--color-input-bg)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-border)'
                    }} />
                  ))}
                </div>
              </div>
            )}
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
              onClick={handleBack}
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
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Layout>
  );
}