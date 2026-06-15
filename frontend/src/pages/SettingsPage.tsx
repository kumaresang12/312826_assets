import { useEffect, useState } from 'react'
import { get_settings, update_settings } from '../api-client'
import type { SettingsResponse, SettingsUpdate } from '../types'
export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<SettingsUpdate>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_settings()
        setSettings(data)
        setForm({ settings: data.settings })
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [])
  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await update_settings(form)
      setSettings(updated)
      setToast('Settings saved')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const updateSetting = (key: string, value: unknown) => {
    setForm(prev => ({
      ...prev,
      settings: { ...(prev.settings || {}), [key]: value }
    }))
  }
  const getSetting = (key: string, defaultValue: unknown = '') => {
    return (form.settings as Record<string, unknown>)?.[key] ?? defaultValue
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!settings) return <div className="empty-state">Settings not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <h1>Settings</h1>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>General</h3>
          <div className="form-group">
            <label>Default Agent Timeout (seconds)</label>
            <input type="number" value={String(getSetting('default_agent_timeout', ''))} onChange={e => updateSetting('default_agent_timeout', Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label>Max Concurrent Executions</label>
            <input type="number" value={String(getSetting('max_concurrent_executions', ''))} onChange={e => updateSetting('max_concurrent_executions', Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label>Retention Days</label>
            <input type="number" value={String(getSetting('retention_days', ''))} onChange={e => updateSetting('retention_days', Number(e.target.value))} />
          </div>
        </div>
        <div className="detail-card">
          <h3>Notifications</h3>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('email_enabled', false))} onChange={e => updateSetting('email_enabled', e.target.checked)} />
              Email Notifications
            </label>
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('slack_enabled', false))} onChange={e => updateSetting('slack_enabled', e.target.checked)} />
              Slack Notifications
            </label>
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('webhook_enabled', false))} onChange={e => updateSetting('webhook_enabled', e.target.checked)} />
              Webhook Notifications
            </label>
          </div>
        </div>
        <div className="detail-card">
          <h3>Feature Flags</h3>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('advanced_analytics', false))} onChange={e => updateSetting('advanced_analytics', e.target.checked)} />
              Advanced Analytics
            </label>
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('experimental_agents', false))} onChange={e => updateSetting('experimental_agents', e.target.checked)} />
              Experimental Agents
            </label>
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={Boolean(getSetting('auto_scaling', false))} onChange={e => updateSetting('auto_scaling', e.target.checked)} />
              Auto Scaling
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}