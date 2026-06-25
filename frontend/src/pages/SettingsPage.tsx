import { useState, useEffect, useCallback } from 'react';
import { list_settings, update_setting } from '../api-client';
import type { SettingResponse, SettingListParams, Category } from '../types';
import { CATEGORY_OPTIONS } from '../types';
export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Category | 'all'>('all');
  const [editSetting, setEditSetting] = useState<SettingResponse | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showValue, setShowValue] = useState<Record<string, boolean>>({});
  const loadSettings = useCallback(async (params: SettingListParams) => {
    setLoading(true);
    try {
      const data = await list_settings(params);
      setSettings(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const params: SettingListParams = {};
    if (activeTab !== 'all') {
      params.category = activeTab;
    }
    loadSettings(params);
  }, [activeTab, loadSettings]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = (setting: SettingResponse) => {
    setEditSetting(setting);
    setEditValue(setting.value);
  };
  const handleUpdate = async () => {
    if (!editSetting) return;
    try {
      await update_setting(editSetting.id, { value: editValue });
      setEditSetting(null);
      setToast('Setting updated successfully');
      loadSettings(activeTab !== 'all' ? { category: activeTab } : {});
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleShowValue = (id: string) => {
    setShowValue((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };
  const renderValue = (setting: SettingResponse) => {
    if (setting.is_sensitive && !showValue[setting.id]) {
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ••••••••
          <button className="btn-icon" onClick={() => toggleShowValue(setting.id)} title="Show">👁️</button>
        </span>
      );
    }
    if (setting.value_type === 'boolean') {
      return setting.value === 'true' ? '✓ Enabled' : '✗ Disabled';
    }
    return (
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {setting.value}
        {setting.is_sensitive && (
          <button className="btn-icon" onClick={() => toggleShowValue(setting.id)} title="Hide">🙈</button>
        )}
      </span>
    );
  };
  const renderEditInput = () => {
    if (!editSetting) return null;
    if (editSetting.value_type === 'boolean') {
      return (
        <select
          className="form-select"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
        >
          <option value="true">Enabled</option>
          <option value="false">Disabled</option>
        </select>
      );
    }
    if (editSetting.value_type === 'number') {
      return (
        <input
          type="number"
          className="form-input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
        />
      );
    }
    if (editSetting.value_type === 'json') {
      return (
        <textarea
          className="form-input"
          rows={4}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
        />
      );
    }
    return (
      <input
        type={editSetting.is_sensitive ? 'password' : 'text'}
        className="form-input"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
      />
    );
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>
      <div className="tabs">
        <div
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All
        </div>
        {CATEGORY_OPTIONS.map((cat) => (
          <div
            key={cat}
            className={`tab ${activeTab === cat ? 'active' : ''}`}
            onClick={() => setActiveTab(cat)}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : settings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">⚙️</div>
            <p>No settings found</p>
          </div>
        ) : (
          settings.map((setting) => (
            <div key={setting.id} className="setting-item">
              <div className="setting-info">
                <div className="setting-label">{setting.label}</div>
                {setting.description && (
                  <div className="setting-desc">{setting.description}</div>
                )}
                <div className="setting-desc" style={{ marginTop: '0.25rem' }}>
                  Updated: {formatDate(setting.updated_at)}
                </div>
              </div>
              <div className="setting-value">
                {renderValue(setting)}
                <button className="btn-icon" onClick={() => openEdit(setting)} title="Edit">✏️</button>
              </div>
            </div>
          ))
        )}
      </div>
      {editSetting && (
        <div className="modal-overlay" onClick={() => setEditSetting(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Setting</h2>
              <button className="btn-icon" onClick={() => setEditSetting(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">{editSetting.label}</label>
                {editSetting.description && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    {editSetting.description}
                  </p>
                )}
                {renderEditInput()}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditSetting(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}