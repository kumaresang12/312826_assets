import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_connectors, upload_file } from '../api-client';
import { useWizard } from '../contexts/AgentCreationWizardContext';
import type { ConnectorResponse, FileResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', completed: true },
  { label: 'Knowledge', active: true },
  { label: 'Test & Preview', completed: false },
  { label: 'Publish', completed: false },
];

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state, setState } = useWizard();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [connectors, setConnectors] = useState<ConnectorResponse[]>([]);
  const [selectedConnectorIds, setSelectedConnectorIds] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<FileResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    const fetchConnectors = async () => {
      setIsLoading(true);
      try {
        const response = await get_connectors();
        setConnectors(response.items);
        if (state.knowledge?.connector_ids) {
          setSelectedConnectorIds(state.knowledge.connector_ids);
        }
        if (state.knowledge?.files) {
          setUploadedFiles(state.knowledge.files);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchConnectors();
  }, [state.knowledge]);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    try {
      const uploadPromises = Array.from(files).map(file => upload_file(file, 'knowledge'));
      const results = await Promise.all(uploadPromises);
      setUploadedFiles(prev => [...prev, ...results]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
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
    setState({
      ...state,
      knowledge: {
        files: uploadedFiles,
        file_ids: uploadedFiles.map(f => f.id),
        connector_ids: selectedConnectorIds,
      },
    });
    navigate('/agents/create/preview');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/marketplace');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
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
              width: '35%', 
              height: '100%', 
              background: 'linear-gradient(90deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              borderRadius: 2
            }} />
          </div>
          <span style={{ fontSize: 'var(--font-overline)', color: 'var(--color-primary)', marginBottom: 'var(--space-6)' }}>35% completed</span>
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
                  background: idx === 3 ? 'rgba(70, 175, 184, 0.08)' : 'transparent'
                }}
              >
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  border: idx < 3 ? '2px solid var(--color-info)' : idx === 3 ? '2px solid var(--color-warning)' : '1px solid var(--color-border)',
                  background: idx < 3 ? 'var(--color-info)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {idx < 3 && <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 12, height: 12, filter: 'brightness(0) invert(1)' }} />}
                  {idx === 3 && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-warning)' }} />}
                </div>
                <span style={{ 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: idx === 3 ? 500 : 400,
                  color: idx === 3 ? 'var(--color-accent)' : 'var(--color-primary)'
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
                Connect knowledge
              </h1>
              <p style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)', lineHeight: 1.5 }}>
                Upload files to make your agent smarter.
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
              <div className="upload-section">
                <label style={{ 
                  display: 'block', 
                  fontSize: 'var(--font-caption)', 
                  fontWeight: 500, 
                  color: 'var(--color-accent)',
                  marginBottom: 'var(--space-3)'
                }}>
                  Upload Agent Knowledge Base
                </label>
                <div 
                  className="file-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  style={{
                    border: `2px dashed ${isDragOver ? 'var(--color-warning)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-10) var(--space-6)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    background: isDragOver ? 'rgba(70, 175, 184, 0.05)' : 'var(--color-secondary)',
                    transition: 'all 0.2s ease'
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
                  <img 
                    src={`${BASE}/icons/arrow-3-2.svg`} 
                    alt="upload" 
                    style={{ 
                      width: 24, 
                      height: 24, 
                      marginBottom: 'var(--space-3)',
                      opacity: 0.6,
                      transform: 'rotate(180deg)'
                    }} 
                  />
                  <span style={{ 
                    fontSize: 'var(--font-caption)', 
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    {isUploading ? 'Uploading...' : 'Drop files here or click to upload'}
                  </span>
                  <span style={{ 
                    fontSize: 'var(--font-overline)', 
                    color: 'var(--color-primary)'
                  }}>
                    Supports: PDF, DOCX, CSV, TXT
                  </span>
                </div>
              </div>
              {uploadedFiles.length > 0 && (
                <div className="files-list">
                  <label style={{ 
                    display: 'block', 
                    fontSize: 'var(--font-caption)', 
                    fontWeight: 500, 
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-3)'
                  }}>
                    Uploaded Files ({uploadedFiles.length})
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    {uploadedFiles.map((file) => (
                      <div 
                        key={file.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-3) var(--space-4)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--color-secondary)'
                        }}
                      >
                        <img 
                          src={`${BASE}/icons/clipboard-check.svg`} 
                          alt="file" 
                          style={{ width: 18, height: 18, opacity: 0.6 }} 
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ 
                            fontSize: 'var(--font-caption)', 
                            color: 'var(--color-accent)',
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {file.filename}
                          </span>
                          <span style={{ 
                            fontSize: 'var(--font-overline)', 
                            color: 'var(--color-primary)'
                          }}>
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(file.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: 4,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <span style={{ fontSize: 16, color: 'var(--color-primary)' }}>×</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!isLoading && connectors.length > 0 && (
                <div className="connectors-section">
                  <label style={{ 
                    display: 'block', 
                    fontSize: 'var(--font-caption)', 
                    fontWeight: 500, 
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-3)'
                  }}>
                    Connect Data Sources (Optional)
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-3)' }}>
                    {connectors.map((connector) => (
                      <div 
                        key={connector.id}
                        className="connector-card"
                        onClick={() => handleConnectorToggle(connector.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-3) var(--space-4)',
                          border: `1px solid ${selectedConnectorIds.includes(connector.id) ? 'var(--color-warning)' : 'var(--color-border)'}`,
                          borderRadius: 'var(--radius-sm)',
                          background: selectedConnectorIds.includes(connector.id) ? 'rgba(70, 175, 184, 0.05)' : 'var(--color-secondary)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedConnectorIds.includes(connector.id)}
                          onChange={() => handleConnectorToggle(connector.id)}
                          style={{
                            width: 16,
                            height: 16,
                            accentColor: 'var(--color-warning)',
                            cursor: 'pointer'
                          }}
                        />
                        {connector.icon_url ? (
                          <img src={connector.icon_url} alt={connector.name} style={{ width: 20, height: 20 }} />
                        ) : (
                          <img src={`${BASE}/icons/grid-01.svg`} alt={connector.name} style={{ width: 20, height: 20, opacity: 0.6 }} />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ 
                            fontSize: 'var(--font-caption)', 
                            color: 'var(--color-accent)',
                            display: 'block'
                          }}>
                            {connector.name}
                          </span>
                          <span style={{ 
                            fontSize: 'var(--font-overline)', 
                            color: 'var(--color-primary)'
                          }}>
                            {connector.category}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {isLoading && (
                <div style={{
                  padding: 'var(--space-4)',
                  textAlign: 'center',
                  color: 'var(--color-primary)',
                  fontSize: 'var(--font-caption)'
                }}>
                  Loading connectors...
                </div>
              )}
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
                onClick={handleBack}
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
                style={{
                  padding: 'var(--space-3) var(--space-8)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-info) 100%)',
                  fontSize: 'var(--font-caption)',
                  fontWeight: 500,
                  color: 'var(--color-secondary)',
                  cursor: 'pointer'
                }}
              >
                Next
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
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, marginLeft: 'auto' }}>
                    <img src={`${BASE}/icons/paragraph.svg`} alt="more" style={{ width: 14, height: 14, opacity: 0.5 }} />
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