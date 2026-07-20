import { useState, useEffect } from 'react';

interface RevenueData {
  total_revenue: number;
  total_bookings: number;
  average_daily_rate: number;
  revenue_per_available_room: number;
  daily_revenue: Array<{
    date: string;
    revenue: number;
    bookings: number;
  }>;
}

interface RevenuePageProps {
  propertyId: string;
  startDate: string;
  endDate: string;
}

export default function RevenuePage({ propertyId, startDate, endDate }: RevenuePageProps) {
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, [propertyId, startDate, endDate]);

  const loadReport = async () => {
    try {
      setLoading(true);
      // Mock data for now - replace with actual API call when available
      const mockData: RevenueData = {
        total_revenue: 125000,
        total_bookings: 450,
        average_daily_rate: 278.89,
        revenue_per_available_room: 208.33,
        daily_revenue: [
          { date: '2024-01-01', revenue: 4200, bookings: 15 },
          { date: '2024-01-02', revenue: 4800, bookings: 17 },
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

  if (loading) return <div className="loading">Loading revenue report...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="error">No data available</div>;

  return (
    <div>
      <h2>Revenue Report</h2>
      <p>Period: {startDate} to {endDate}</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Total Revenue</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>
            ${data.total_revenue.toFixed(2)}
          </p>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Total Bookings</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{data.total_bookings}</p>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>Average Daily Rate</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            ${data.average_daily_rate.toFixed(2)}
          </p>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <h3>RevPAR</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>
            ${data.revenue_per_available_room.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Revenue</th>
              <th>Bookings</th>
            </tr>
          </thead>
          <tbody>
            {data.daily_revenue.map((day, index) => (
              <tr key={index}>
                <td>{day.date}</td>
                <td>${day.revenue.toFixed(2)}</td>
                <td>{day.bookings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}