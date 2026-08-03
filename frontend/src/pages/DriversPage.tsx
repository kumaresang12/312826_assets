import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { DriverResponse, CreateDriverRequest, UpdateDriverRequest, LICENSE_TYPE_OPTIONS, DRIVER_STATUS_OPTIONS } from '../types';
import { get_fleet, create_driver, update_driver } from '../api-client';

export default function DriversPage() {
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null);
  const [form, setForm] = useState<CreateDriverRequest>({
    name: '',
    license_type: 'B',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadDrivers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDrivers = async () => {
    try {
      setLoading(true);
      const fleet = await get_fleet();
      setDrivers(fleet.drivers);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingDriver) {
        const updatedDriver = await update_driver(editingDriver.id, form as UpdateDriverRequest);
        setDrivers(drivers.map(d => d.id === updatedDriver.id ? updatedDriver : d));
        setToast('Driver updated successfully');
      } else {
        const newDriver = await create_driver(form);
        setDrivers([newDriver, ...drivers]);
        setToast('Driver created successfully');
      }
      closeModal();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openModal = (driver?: DriverResponse) => {
    if (driver) {
      setEditingDriver(driver);
      setForm({
        name: driver.name,
        license_type: driver.license_type,
        experience_years: driver.experience_years,
        max_hours_daily: driver.max_hours_daily,
        max_hours_weekly: driver.max_hours_weekly,
        phone: driver.phone,
        email: driver.email,
      });
    } else {
      setEditingDriver(null);
      setForm({
        name: '',
        license_type: 'B',
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingDriver(null);
  };

  const columns: Column<DriverResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'license_type',
      header: 'License',
      render: (value) => (
        <span className={`status-pill license-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'experience_years', header: 'Experience (years)' },
    { key: 'max_hours_daily', header: 'Max Hours/Day' },
    { key: 'max_hours_weekly', header: 'Max Hours/Week' },
    { key: 'phone', header: 'Phone', render: (value) => String(value || 'N/A') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, driver) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openModal(driver)}>
          Edit
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <p className="page-subtitle">Manage fleet drivers</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Drivers</h2>
          <button className="btn btn-primary" onClick={() => openModal()}>
            + Add Driver
          </button>
        </div>

        <div className="card-content">
          <DataTable<DriverResponse>
            data={drivers}
            columns={columns}
            loading={loading}
            emptyMessage="No drivers found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingDriver ? 'Edit Driver' : 'Add Driver'}</h3>
              <button className="btn btn-sm btn-secondary" onClick={closeModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Type *</label>
                  <select
                    className="form-select"
                    value={form.license_type}
                    onChange={(e) => setForm({ ...form, license_type: e.target.value as any })}
                    required
                  >
                    {LICENSE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Experience (years)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={form.experience_years || ''}
                    onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Hours Daily</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="10"
                    value={form.max_hours_daily || ''}
                    onChange={(e) => setForm({ ...form, max_hours_daily: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Hours Weekly</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="48"
                    value={form.max_hours_weekly || ''}
                    onChange={(e) => setForm({ ...form, max_hours_weekly: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDriver ? 'Update Driver' : 'Add Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}