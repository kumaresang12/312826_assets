import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import { get_conversions, create_conversion, get_timezones } from '../api-client';
import type { 
  ConversionResponse, 
  ConversionListParams, 
  CreateConversionRequest,
  TimezoneResponse 
} from '../types';

function ConversionsPage() {
  const [conversions, setConversions] = useState<ConversionResponse[]>([]);
  const [timezones, setTimezones] = useState<TimezoneResponse[]>([]);
  const [filters, setFilters] = useState<ConversionListParams>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateConversionRequest>({
    from_timezone: '',
    to_timezone: '',
    datetime: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadConversions = async (params: ConversionListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_conversions(params);
      setConversions(response.conversions);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTimezones = async () => {
    try {
      const response = await get_timezones();
      setTimezones(response.timezones);
    } catch (err) {
      console.error('Failed to load timezones:', err);
    }
  };

  useEffect(() => {
    loadConversions(filters);
  }, [filters]);

  useEffect(() => {
    loadTimezones();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ConversionListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newConversion = await create_conversion(form);
      setConversions(prev => [newConversion, ...prev]);
      setShowModal(false);
      setForm({ from_timezone: '', to_timezone: '', datetime: '' });
      setToast('Conversion created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const swapTimezones = () => {
    setForm(prev => ({
      ...prev,
      from_timezone: prev.to_timezone,
      to_timezone: prev.from_timezone
    }));
  };

  const columns = [
    {
      key: 'from_timezone' as keyof ConversionResponse,
      header: 'From Timezone'
    },
    {
      key: 'to_timezone' as keyof ConversionResponse,
      header: 'To Timezone'
    },
    {
      key: 'from_datetime' as keyof ConversionResponse,
      header: 'From Date/Time',
      render: (value: string) => new Date(value).toLocaleString()
    },
    {
      key: 'to_datetime' as keyof ConversionResponse,
      header: 'To Date/Time',
      render: (value: string) => new Date(value).toLocaleString()
    },
    {
      key: 'created_at' as keyof ConversionResponse,
      header: 'Created',
      render: (value: string) => new Date(value).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Timezone Converter</h1>
        <p className="page-subtitle">Convert time between different timezones</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">From Timezone</label>
          <select 
            className="select"
            value={filters.from_timezone || ''}
            onChange={(e) => handleFilterChange('from_timezone', e.target.value)}
          >
            <option value="">All timezones</option>
            {timezones.map(tz => (
              <option key={tz.id} value={tz.id}>{tz.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">To Timezone</label>
          <select 
            className="select"
            value={filters.to_timezone || ''}
            onChange={(e) => handleFilterChange('to_timezone', e.target.value)}
          >
            <option value="">All timezones</option>
            {timezones.map(tz => (
              <option key={tz.id} value={tz.id}>{tz.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
          >
            + Convert Time
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <div className="loading">Loading conversions...</div>}
      {!loading && <DataTable data={conversions} columns={columns} />}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Convert Time</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">From Timezone <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.from_timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, from_timezone: e.target.value }))}
                    required
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">To Timezone <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={form.to_timezone}
                    onChange={(e) => setForm(prev => ({ ...prev, to_timezone: e.target.value }))}
                    required
                  >
                    <option value="">Select timezone</option>
                    {timezones.map(tz => (
                      <option key={tz.id} value={tz.id}>{tz.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <button 
                    type="button" 
                    className="btn btn-secondary btn-small"
                    onClick={swapTimezones}
                  >
                    ↔ Swap Timezones
                  </button>
                </div>
                <div className="form-group">
                  <label className="form-label">Date/Time <span className="form-required">*</span></label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.datetime}
                    onChange={(e) => setForm(prev => ({ ...prev, datetime: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Convert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ConversionsPage;