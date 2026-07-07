import { useState, useEffect } from 'react'
import { get_settings, update_setting } from '../api-client'
import type { SettingResponse, SettingRequest, Category } from '../types'
import { CATEGORY_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingResponse[]>([])
  const [filteredSettings, setFilteredSettings] = useState<SettingResponse[]>([])
  const [activeCategory, setActiveCategory] = useState<Category>('system')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingSetting, setEditingSetting] = useState<SettingResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<SettingRequest>({ value: '' })

  useEffect(() => {
    loadSettings()
  }, [])

  useEffect(() => {
    setFilteredSettings(settings.filter(s => s.category === activeCategory))
  }, [settings, activeCategory])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadSettings = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_settings()
      setSettings(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateSetting = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSetting) return
    try {
      const updatedSetting = await update_setting(editingSetting.key, editForm)
      setSettings(settings.map(s => s.key === updatedSetting.key ? updatedSetting : s))
      setShowEditModal(false)
      setEditingSetting(null)
      setToast('Setting updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (setting: SettingResponse) => {
    setEditingSetting(setting)
    setEditForm({ value: setting.value })
    setShowEditModal(true)
  }

  const columns: Column<SettingResponse>[] = [
    { key: 'key', header: 'Key' },
    { key: 'description', header: 'Description' },
    {
      key: 'value',
      header: 'Value',
      render: (value, setting) => 
        setting.is_sensitive ? '••••••••' : String(value)
    },
    { key: 'category', header: 'Category' },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'key',
      header: 'Actions',
      render: (_, setting) => (
        <button
          className="btn btn-secondary btn-small"
          onClick={() => openEditModal(setting)}
        >
          Edit
        </button>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">System Settings</h2>
        </div>

        <div className="tabs">
          {CATEGORY_OPTIONS.map(category => (
            <button
              key={category}
              className={`tab-button ${activeCategory === category ? 'active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="loading">Loading settings...</div>
        ) : error ? (
          <p style={{ color: 'var(--error)' }}>{error}</p>
        ) : (
          <DataTable data={filteredSettings} columns={columns} />
        )}
      </div>

      {showEditModal && editingSetting && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Setting</h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateSetting}>
              <div className="form-group">
                <label className="form-label">Key</label>
                <input
                  type="text"
                  className="form-input"
                  disabled
                  value={editingSetting.key}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  disabled
                  value={editingSetting.description}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Value *</label>
                <input
                  type={editingSetting.is_sensitive ? 'password' : 'text'}
                  className="form-input"
                  required
                  value={editForm.value}
                  onChange={(e) => setEditForm({ value: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Setting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </>
  )
}