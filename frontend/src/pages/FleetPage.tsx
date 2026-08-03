import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { VehicleResponse, DriverResponse, CreateVehicleRequest, UpdateVehicleRequest, CreateDriverRequest, UpdateDriverRequest, FleetListParams, VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS, DRIVER_STATUS_OPTIONS, LICENSE_TYPE_OPTIONS } from '../types';
import { get_fleet, create_vehicle, update_vehicle, create_driver, update_driver } from '../api-client';

export default function FleetPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null);
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null);
  const [vehicleForm, setVehicleForm] = useState<CreateVehicleRequest>({
    registration: '',
    vehicle_type: 'VAN',
    max_weight_kg: 0,
    max_volume_m3: 0,
    max_pallet_positions: 0,
    daily_cost: 0,
    cost_per_km: 0,
    cost_per_hour: 0,
  });
  const [driverForm, setDriverForm] = useState<CreateDriverRequest>({
    name: '',
    license_type: 'B',
  });
  const [filters, setFilters] = useState<FleetListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadFleetData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadFleetData = async () => {
    try {
      setLoading(true);
      const fleet = await get_fleet(filters);
      setVehicles(fleet.vehicles);
      setDrivers(fleet.drivers);
      setSummary(fleet.summary);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newVehicle = await create_vehicle(vehicleForm);
      setVehicles([newVehicle, ...vehicles]);
      setShowVehicleModal(false);
      setVehicleForm({
        registration: '',
        vehicle_type: 'VAN',
        max_weight_kg: 0,
        max_volume_m3: 0,
        max_pallet_positions: 0,
        daily_cost: 0,
        cost_per_km: 0,
        cost_per_hour: 0,
      });
      setToast('Vehicle created successfully');
      loadFleetData();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newDriver = await create_driver(driverForm);
      setDrivers([newDriver, ...drivers]);
      setShowDriverModal(false);
      setDriverForm({
        name: '',
        license_type: 'B',
      });
      setToast('Driver created successfully');
      loadFleetData();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;
    try {
      const updatedVehicle = await update_vehicle(editingVehicle.id, vehicleForm as UpdateVehicleRequest);
      setVehicles(vehicles.map(v => v.id === updatedVehicle.id ? updatedVehicle : v));
      setEditingVehicle(null);
      setShowVehicleModal(false);
      setToast('Vehicle updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;
    try {
      const updatedDriver = await update_driver(editingDriver.id, driverForm as UpdateDriverRequest);
      setDrivers(drivers.map(d => d.id === updatedDriver.id ? updatedDriver : d));
      setEditingDriver(null);
      setShowDriverModal(false);
      setToast('Driver updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openVehicleModal = (vehicle?: VehicleResponse) => {
    if (vehicle) {
      setEditingVehicle(vehicle);
      setVehicleForm({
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
      setVehicleForm({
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
    setShowVehicleModal(true);
  };

  const openDriverModal = (driver?: DriverResponse) => {
    if (driver) {
      setEditingDriver(driver);
      setDriverForm({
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
      setDriverForm({
        name: '',
        license_type: 'B',
      });
    }
    setShowDriverModal(true);
  };

  const vehicleColumns: Column<VehicleResponse>[] = [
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
      key: 'id',
      header: 'Actions',
      render: (_, vehicle) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openVehicleModal(vehicle)}>
          Edit
        </button>
      ),
    },
  ];

  const driverColumns: Column<DriverResponse>[] = [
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
    { key: 'phone', header: 'Phone', render: (value) => String(value || 'N/A') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, driver) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openDriverModal(driver)}>
          Edit
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Fleet Management</h1>
        <p className="page-subtitle">Manage vehicles and drivers</p>
      </div>

      <div className="summary-grid">
        <div className="summary-card">
          <div className="summary-label">Total Vehicles</div>
          <div className="summary-value">{summary.total_vehicles || 0}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Available Vehicles</div>
          <div className="summary-value">{summary.available_vehicles || 0}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Total Drivers</div>
          <div className="summary-value">{summary.total_drivers || 0}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Available Drivers</div>
          <div className="summary-value">{summary.available_drivers || 0}</div>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Vehicle Type</label>
          <select
            className="form-select"
            value={filters.vehicle_type || ''}
            onChange={(e) => setFilters({ ...filters, vehicle_type: e.target.value || undefined })}
          >
            <option value="">All Types</option>
            {VEHICLE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
          >
            <option value="">All Statuses</option>
            {[...VEHICLE_STATUS_OPTIONS, ...DRIVER_STATUS_OPTIONS].map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={loadFleetData}>
          Refresh
        </button>
      </div>

      <div className="fleet-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Vehicles</h3>
            <button className="btn btn-primary" onClick={() => openVehicleModal()}>
              + Add Vehicle
            </button>
          </div>
          <div className="card-content">
            <DataTable<VehicleResponse>
              data={vehicles}
              columns={vehicleColumns}
              loading={loading}
              emptyMessage="No vehicles found"
            />
          </div>
        </div>
      </div>

      <div className="fleet-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Drivers</h3>
            <button className="btn btn-primary" onClick={() => openDriverModal()}>
              + Add Driver
            </button>
          </div>
          <div className="card-content">
            <DataTable<DriverResponse>
              data={drivers}
              columns={driverColumns}
              loading={loading}
              emptyMessage="No drivers found"
            />
          </div>
        </div>
      </div>

      {showVehicleModal && (
        <div className="modal-overlay" onClick={() => setShowVehicleModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowVehicleModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={editingVehicle ? handleEditVehicle : handleCreateVehicle}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Registration *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={vehicleForm.registration}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, registration: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={vehicleForm.vehicle_type}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_type: e.target.value as any })}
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
                    value={vehicleForm.max_weight_kg}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, max_weight_kg: Number(e.target.value) })}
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
                    value={vehicleForm.max_volume_m3}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, max_volume_m3: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Pallet Positions *</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={vehicleForm.max_pallet_positions}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, max_pallet_positions: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={vehicleForm.hazmat_capable || false}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, hazmat_capable: e.target.checked })}
                    />
                    Hazmat Capable
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowVehicleModal(false)}>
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

      {showDriverModal && (
        <div className="modal-overlay" onClick={() => setShowDriverModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingDriver ? 'Edit Driver' : 'Add Driver'}</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowDriverModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={editingDriver ? handleEditDriver : handleCreateDriver}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={driverForm.name}
                    onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Type *</label>
                  <select
                    className="form-select"
                    value={driverForm.license_type}
                    onChange={(e) => setDriverForm({ ...driverForm, license_type: e.target.value as any })}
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
                    value={driverForm.experience_years || ''}
                    onChange={(e) => setDriverForm({ ...driverForm, experience_years: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={driverForm.phone || ''}
                    onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={driverForm.email || ''}
                    onChange={(e) => setDriverForm({ ...driverForm, email: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDriverModal(false)}>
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