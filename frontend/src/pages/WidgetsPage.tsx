import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_widgets, update_dashboard_widgets } from '../api-client';
import type { DashboardWidgetConfig } from '../types';

export default function WidgetsPage() {
  const navigate = useNavigate();
  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_dashboard_widgets();
        setWidgets(res.widgets);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleVisibility = (id: string) => {
    setWidgets(widgets.map(w => w.widget_id === id ? { ...w, is_visible: !w.is_visible } : w));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await update_dashboard_widgets({ widgets });
      setToast('Dashboard saved');
      navigate('/dashboard');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customize Dashboard</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back</button>
      </div>

      <div className="card">
        <div className="card-body">
          {widgets.map(w => (
            <div key={w.widget_id} className="attendance-row mb-1">
              <div>
                <span className="attendance-student">{w.title}</span>
                <span className="text-muted text-sm" style={{ marginLeft: '8px' }}>{w.widget_type}</span>
              </div>
              <label className="form-checkbox-group">
                <input type="checkbox" className="form-checkbox" checked={w.is_visible} onChange={() => toggleVisibility(w.widget_id)} />
                Visible
              </label>
            </div>
          ))}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </div>

      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}