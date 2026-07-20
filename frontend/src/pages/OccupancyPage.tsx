import { useState, useEffect } from 'react';

interface OccupancyData {
  overall_occupancy_rate: number;
  total_rooms: number;
  total_nights: number;
  occupied_nights: number;
  daily_occupancy: Array<{
    date: string;
    occupied_rooms: number;
    total_rooms: number;
    occupancy_rate: number;
  }>;
}

interface OccupancyPageProps {
  propertyId: string;
  startDate: string;
  endDate: string;
}

export default function OccupancyPage({ propertyId, startDate, endDate }: OccupancyPageProps) {
  const [data, setData] = useState<OccupancyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, [propertyId, startDate, endDate]);

  const loadReport = async () => {
    try {
      setLoading(true);
      // Mock data for now - replace with actual API call when available
      const mockData: OccupancyData = {
        overall_occupancy_rate: 0.75,
        total_rooms: 100,
        total_nights: 3000,
        occupied_nights: 2250,
        daily_occupancy: [
          { date: '2024-01-01', occupied_rooms: 75, total_rooms: 100, occupancy_rate: 0.75 },
          { date: '2024-01-02', occupied_rooms: 80, total_rooms: 100, occupancy_rate: 0.80 },
        ]
      };
      setData(mockData);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading occupancy report...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="error">No data available</div>;

  return (
    <div>
      <h2>Occupancy Report</h2>
      <p>Period: {startDate} to {endDate}</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Overall Occupancy Rate</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>
            {(data.overall_occupancy_rate * 100).toFixed(1)}%
          </p>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Total Rooms</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{data.total_rooms}</p>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Occupied Nights</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            {data.occupied_nights} / {data.total_nights}
          </p>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Occupied Rooms</th>
              <th>Total Rooms</th>
              <th>Occupancy Rate</th>
            </tr>
          </thead>
          <tbody>
            {data.daily_occupancy.map((day, index) => (
              <tr key={index}>
                <td>{day.date}</td>
                <td>{day.occupied_rooms}</td>
                <td>{day.total_rooms}</td>
                <td>{(day.occupancy_rate * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}