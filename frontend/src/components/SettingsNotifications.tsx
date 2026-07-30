import { useState, useEffect } from 'react';
import {
  Bell,
  Mail,
  MessageSquare,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { getNotificationConfig, updateNotificationConfig, getCategories } from '../api-client';
import type {
  NotificationConfiguration,
  RoleNotificationRule,
  SLANotificationRule,
  NotificationEvent,
  NotificationChannel,
  Category,
  UserRole
} from '../types';

const EVENTS: { value: NotificationEvent; label: string }[] = [
  { value: 'request_created', label: 'Request Created' },
  { value: 'request_assigned', label: 'Request Assigned' },
  { value: 'status_changed', label: 'Status Changed' },
  { value: 'comment_added', label: 'Comment Added' },
  { value: 'sla_approaching', label: 'SLA Approaching' },
  { value: 'sla_breached', label: 'SLA Breached' },
  { value: 'request_resolved', label: 'Request Resolved' },
];

const CHANNELS: { value: NotificationChannel; label: string; icon: React.ReactNode }[] = [
  { value: 'email', label: 'Email', icon: <Mail size={16} /> },
  { value: 'in_app', label: 'In-App', icon: <Bell size={16} /> },
  { value: 'slack', label: 'Slack', icon: <MessageSquare size={16} /> },
];

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'employee', label: 'Employee' },
  { value: 'agent', label: 'Agent' },
  { value: 'admin', label: 'Admin' },
];

export default function SettingsNotifications() {
  const [config, setConfig] = useState<NotificationConfiguration | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['global', 'role']));

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [configData, categoriesData] = await Promise.all([
        getNotificationConfig(),
        getCategories(),
      ]);
      setConfig(configData);
      setCategories(categoriesData.filter(c => !c.parent_id));
    } catch (error) {
      console.error('Failed to load notification config:', error);
    } finally {
      setLoading(false);
    }
  }

  async function saveConfig() {
    if (!config) return;

    setSaving(true);
    setSaveSuccess(false);
    try {
      await updateNotificationConfig(config);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setSaving(false);
    }
  }

  function toggleSection(section: string) {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  }

  function updateGlobalToggle(key: keyof NotificationConfiguration, value: boolean | string) {
    if (!config) return;
    setConfig({ ...config, [key]: value });
  }

  function toggleRoleRuleEvent(rule: RoleNotificationRule, event: NotificationEvent) {
    if (!config) return;
    const newRules = config.role_rules.map(r => {
      if (r.id === rule.id) {
        const events = r.events.includes(event)
          ? r.events.filter(e => e !== event)
          : [...r.events, event];
        return { ...r, events };
      }
      return r;
    });
    setConfig({ ...config, role_rules: newRules });
  }

  function toggleRoleRuleChannel(rule: RoleNotificationRule, channel: NotificationChannel) {
    if (!config) return;
    const newRules = config.role_rules.map(r => {
      if (r.id === rule.id) {
        const channels = r.channels.includes(channel)
          ? r.channels.filter(c => c !== channel)
          : [...r.channels, channel];
        return { ...r, channels };
      }
      return r;
    });
    setConfig({ ...config, role_rules: newRules });
  }

  function toggleRoleRuleActive(rule: RoleNotificationRule) {
    if (!config) return;
    const newRules = config.role_rules.map(r => {
      if (r.id === rule.id) {
        return { ...r, is_active: !r.is_active };
      }
      return r;
    });
    setConfig({ ...config, role_rules: newRules });
  }

  function toggleSlaRuleActive(rule: SLANotificationRule) {
    if (!config) return;
    const newRules = config.sla_rules.map(r => {
      if (r.id === rule.id) {
        return { ...r, is_active: !r.is_active };
      }
      return r;
    });
    setConfig({ ...config, sla_rules: newRules });
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (!config) {
    return (
      <div className="empty-state">
        <AlertCircle size={64} />
        <p className="empty-state-title">Failed to load notification settings</p>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Notification Settings</h1>
            <p className="page-subtitle">Configure how notifications are sent</p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {saveSuccess && (
              <span style={{ color: 'var(--color-success-600)', fontSize: '14px' }}>
                ✓ Saved successfully
              </span>
            )}
            <button className="btn btn-primary" onClick={saveConfig} disabled={saving}>
              {saving ? <div className="spinner" /> : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Global Settings */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          style={{ cursor: 'pointer' }}
          onClick={() => toggleSection('global')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="settings-section-title">Global Settings</h3>
              <p className="settings-section-description">Basic notification preferences</p>
            </div>
            {expandedSections.has('global') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </div>
        </div>
        {expandedSections.has('global') && (
          <div className="settings-section-body">
            <div className="toggle-row">
              <div>
                <span className="toggle-label">Email Notifications</span>
                <div className="toggle-description">Receive notifications via email</div>
              </div>
              <div
                className={`toggle-switch ${config.email_notifications ? 'on' : ''}`}
                onClick={() => updateGlobalToggle('email_notifications', !config.email_notifications)}
              />
            </div>

            <div className="toggle-row">
              <div>
                <span className="toggle-label">In-App Notifications</span>
                <div className="toggle-description">Show notifications in the application</div>
              </div>
              <div
                className={`toggle-switch ${config.in_app_notifications ? 'on' : ''}`}
                onClick={() => updateGlobalToggle('in_app_notifications', !config.in_app_notifications)}
              />
            </div>

            <div className="toggle-row" style={{ borderBottom: 'none' }}>
              <div>
                <span className="toggle-label">Digest Mode</span>
                <div className="toggle-description">How often to send notification digests</div>
              </div>
              <select
                className="filter-select"
                value={config.digest_mode}
                onChange={(e) => updateGlobalToggle('digest_mode', e.target.value)}
                style={{ width: '140px' }}
              >
                <option value="immediate">Immediate</option>
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Role-Based Rules */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          style={{ cursor: 'pointer' }}
          onClick={() => toggleSection('role')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="settings-section-title">Role-Based Rules</h3>
              <p className="settings-section-description">Notifications based on user roles</p>
            </div>
            {expandedSections.has('role') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </div>
        </div>
        {expandedSections.has('role') && (
          <div className="settings-section-body">
            {config.role_rules.map(rule => (
              <div
                key={rule.id}
                style={{
                  padding: '16px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: '12px',
                  background: rule.is_active ? 'transparent' : 'var(--color-gray-50)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      className={`badge badge-${rule.role === 'admin' ? 'error' : rule.role === 'agent' ? 'primary' : 'gray'}`}
                    >
                      {rule.role}
                    </span>
                    <span style={{ fontWeight: 500 }}>
                      {ROLES.find(r => r.value === rule.role)?.label} Notifications
                    </span>
                  </div>
                  <div
                    className={`toggle-switch ${rule.is_active ? 'on' : ''}`}
                    onClick={() => toggleRoleRuleActive(rule)}
                  />
                </div>

                {rule.is_active && (
                  <>
                    <div style={{ marginBottom: '12px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                        Events
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                        {EVENTS.map(event => (
                          <label
                            key={event.value}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 8px',
                              border: '1px solid var(--color-border)',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '12px',
                              cursor: 'pointer',
                              background: rule.events.includes(event.value) ? 'var(--color-primary-50)' : 'transparent',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={rule.events.includes(event.value)}
                              onChange={() => toggleRoleRuleEvent(rule, event.value)}
                              style={{ display: 'none' }}
                            />
                            <span style={{
                              width: 14,
                              height: 14,
                              borderRadius: 3,
                              border: '1px solid var(--color-border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: rule.events.includes(event.value) ? 'var(--color-primary-600)' : 'white',
                              color: 'white',
                              fontSize: 10,
                            }}>
                              {rule.events.includes(event.value) ? '✓' : ''}
                            </span>
                            {event.label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                        Channels
                      </span>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        {CHANNELS.map(channel => (
                          <label
                            key={channel.value}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '8px 12px',
                              border: '1px solid var(--color-border)',
                              borderRadius: 'var(--radius-md)',
                              fontSize: '13px',
                              cursor: 'pointer',
                              background: rule.channels.includes(channel.value) ? 'var(--color-primary-50)' : 'transparent',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={rule.channels.includes(channel.value)}
                              onChange={() => toggleRoleRuleChannel(rule, channel.value)}
                              style={{ display: 'none' }}
                            />
                            {channel.icon}
                            {channel.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SLA-Based Rules */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          style={{ cursor: 'pointer' }}
          onClick={() => toggleSection('sla')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="settings-section-title">SLA-Based Rules</h3>
              <p className="settings-section-description">Notifications when SLAs are at risk or breached</p>
            </div>
            {expandedSections.has('sla') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </div>
        </div>
        {expandedSections.has('sla') && (
          <div className="settings-section-body">
            {config.sla_rules.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--color-text-tertiary)' }}>
                No SLA notification rules configured
              </div>
            ) : (
              config.sla_rules.map(rule => (
                <div
                  key={rule.id}
                  style={{
                    padding: '16px',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    marginBottom: '12px',
                    background: rule.is_active ? 'transparent' : 'var(--color-gray-50)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <span style={{ fontWeight: 500 }}>{rule.name}</span>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                        Trigger: {rule.trigger === 'approaching' ? `${rule.threshold_percent}% of time elapsed` : 'SLA Breached'}
                      </div>
                    </div>
                    <div
                      className={`toggle-switch ${rule.is_active ? 'on' : ''}`}
                      onClick={() => toggleSlaRuleActive(rule)}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Category-Based Rules */}
      <div className="settings-section">
        <div
          className="settings-section-header"
          style={{ cursor: 'pointer' }}
          onClick={() => toggleSection('category')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="settings-section-title">Category-Based Rules</h3>
              <p className="settings-section-description">Notifications for specific categories</p>
            </div>
            {expandedSections.has('category') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </div>
        </div>
        {expandedSections.has('category') && (
          <div className="settings-section-body">
            {config.category_rules.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--color-text-tertiary)' }}>
                No category notification rules configured
              </div>
            ) : (
              config.category_rules.map(rule => {
                const category = categories.find(c => c.id === rule.category_id);
                return (
                  <div
                    key={rule.id}
                    style={{
                      padding: '16px',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-lg)',
                      marginBottom: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <span style={{ fontWeight: 500 }}>{category?.name || 'Unknown Category'}</span>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', marginTop: '4px' }}>
                          Events: {rule.events.map(e => EVENTS.find(ev => ev.value === e)?.label).join(', ')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {rule.channels.map(ch => (
                          <span key={ch} className="badge badge-gray">
                            {CHANNELS.find(c => c.value === ch)?.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </>
  );
}
