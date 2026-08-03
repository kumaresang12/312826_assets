import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { VehicleResponse, CreateVehicleRequest, UpdateVehicleRequest, VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types';
import { get_fleet, create_vehicle, update_vehicle } from '../api-client';

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null);
  const [form, setForm] = useState<CreateVehicleRequest>({
    registration: '',
    vehicle_type: 'VAN',
    max_weight_kg: 0,
    max_volume_m3: 0,
    max_pallet_positions: 0,
    daily_cost: 0,
    cost_per_km: 0,
    cost_per_hour: 0,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadVehicles();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const fleet = await get_fleet();
      setVehicles(fleet.vehicles);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingVehicle) {
        const updatedVehicle = await update_vehicle(editingVehicle.id, form as UpdateVehicleRequest);
        setVehicles(vehicles.map(v => v.id === updatedVehicle.id ? updatedVehicle : v));
        setToast('Vehicle updated successfully');
      } else {
        const newVehicle = await create_vehicle(form);
        setVehicles([newVehicle, ...vehicles]);
        setToast('Vehicle created successfully');
      }
      closeModal();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openModal = (vehicle?: VehicleResponse) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setForm({
        registration: vehicle.registration,
        vehicle_type: vehicle.vehicle_type,
        max_weight_kg: vehicle.max_weight_kg,
        max_volume_m3: vehicle.max_volume_m3,
        max_pallet_positions: vehicle.max_pallet_positions,
        hazmat_capable: vehicle.hazmat_capable,
        daily_cost: vehicle.daily_cost,
        cost_per_km: vehicle.cost_per_km,
        cost_per_hour: vehicle.cost_per_hour,
      });
    } else {
      setEditingVehicle(null);
      setForm({
        registration: '',
        vehicle_type: 'VAN',
        max_weight_kg: 0,
        max_volume_m3: 0,
        max_pallet_positions: 0,
        daily_cost: 0,
        cost_per_km: 0,
        cost_per_hour: 0,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingVehicle(null);
  };

  const columns: Column<VehicleResponse>[] = [
    { key: 'registration', header: 'Registration' },
    {
      key: 'vehicle_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill vehicle-${String(value).toLowerCase()}`}>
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
    { key: 'max_weight_kg', header: 'Max Weight (kg)', render: (value) => Number(value).toFixed(0) },
    { key: 'max_volume_m3', header: 'Max Volume (m³)', render: (value) => Number(value).toFixed(1) },
    { key: 'max_pallet_positions', header: 'Max Pallets' },
    {
      key: 'hazmat_capable',
      header: 'Hazmat',
      render: (value) => value ? 'Yes' : 'No',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, vehicle) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openModal(vehicle)}>
          Edit
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <p className="page-subtitle">Manage fleet vehicles</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Vehicles</h2>
          <button className="btn btn-primary" onClick={() => openModal()}>
            + Add Vehicle
          </button>
        </div>

        <div className="card-content">
          <DataTable<VehicleResponse>
            data={vehicles}
            columns={columns}
            loading={loading}
            emptyMessage="No vehicles found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
              <button className="btn btn-sm btn-secondary" onClick={closeModal}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Registration *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.registration}
                    onChange={(e) => setForm({ ...form, registration: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={form.vehicle_type}
                    onChange={(e) => setForm({ ...form, vehicle_type: e.target.value as any })}
                    required
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Weight (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={form.max_weight_kg}
                    onChange={(e) => setForm({ ...form, max_weight_kg: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Volume (m³) *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.1"
                    value={form.max_volume_m3}
                    onChange={(e) => setForm({ ...form, max_volume_m3: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Pallet Positions *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={form.max_pallet_positions}
                    onChange={(e) => setForm({ ...form, max_pallet_positions: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Daily Cost *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={form.daily_cost}
                    onChange={(e) => setForm({ ...form, daily_cost: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost per KM *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={form.cost_per_km}
                    onChange={(e) => setForm({ ...form, cost_per_km: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost per Hour *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={form.cost_per_hour}
                    onChange={(e) => setForm({ ...form, cost_per_hour: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.hazmat_capable || false}
                      onChange={(e) => setForm({ ...form, hazmat_capable: e.target.checked })}
                    />
                    Hazmat Capable
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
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