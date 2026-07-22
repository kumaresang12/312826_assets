import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_trip } from '../api-client'
import type { TripResponse } from '../types'

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [trip, setTrip] = useState<TripResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadTrip = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_trip(id)
        setTrip(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadTrip()
  }, [id])

  if (loading) return <div className="loading">Loading trip...</div>
  if (error) return <div className="error">Error loading trip: {error}</div>
  if (!trip) return <div className="error">Trip not found</div>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{trip.trip_number}</h2>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/trips')}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`pill pill-${trip.status}`}>{trip.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Route</div>
              <div className="detail-field-value">{trip.route_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Vehicle</div>
              <div className="detail-field-value">{trip.vehicle_license_plate}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Driver</div>
              <div className="detail-field-value">{trip.driver_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Scheduled Departure</div>
              <div className="detail-field-value">{new Date(trip.scheduled_departure).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Actual Departure</div>
              <div className="detail-field-value">
                {trip.actual_departure ? new Date(trip.actual_departure).toLocaleString() : 'N/A'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Estimated Arrival</div>
              <div className="detail-field-value">{new Date(trip.estimated_arrival).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Actual Arrival</div>
              <div className="detail-field-value">
                {trip.actual_arrival ? new Date(trip.actual_arrival).toLocaleString() : 'N/A'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Passenger Count</div>
              <div className="detail-field-value">{trip.passenger_count}</div>
            </div>
            {(trip.current_latitude && trip.current_longitude) && (
              <>
                <div className="detail-field">
                  <div className="detail-field-label">Current Location</div>
                  <div className="detail-field-value">
                    <span className="gps-icon">📍</span> {trip.current_latitude.toFixed(6)}, {trip.current_longitude.toFixed(6)}
                  </div>
                </div>
              </>
            )}
            <div className="detail-field">
              <div className="detail-field-label">Created At</div>
              <div className="detail-field-value">{new Date(trip.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {(trip.current_latitude && trip.current_longitude) && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">Live Location</h3>
          </div>
          <div className="card-content">
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                Map view showing vehicle location at {trip.current_latitude.toFixed(6)}, {trip.current_longitude.toFixed(6)}
              </p>
              <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                Real-time GPS tracking display would be rendered here
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}