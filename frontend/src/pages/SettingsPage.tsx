import { useState, useEffect } from 'react'
import { get_settings, update_settings } from '../api-client'
import type { SystemSettings, SystemSettingsUpdate } from '../types'
export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<SystemSettingsUpdate>({})
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_settings()
        setSettings(res)
        setForm(res)
      } catch (e) { setToast((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [])
  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await update_settings(form)
      setSettings(res)
      setToast('Settings saved')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (!settings) return <div className="error">Failed to load settings</div>
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Settings</h2><p className="page-subtitle">System configuration</p></div>
        <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? 'Saving...' : 'Save Changes'}</button>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label">Institution Name</label>
          <input className="input" value={form.institution_name || ''} onChange={e => setForm({ ...form, institution_name: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Timezone</label>
          <input className="input" value={form.timezone || ''} onChange={e => setForm({ ...form, timezone: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Academic Year Start</label>
          <input className="input" value={form.academic_year_start || ''} onChange={e => setForm({ ...form, academic_year_start: e.target.value })} />
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}