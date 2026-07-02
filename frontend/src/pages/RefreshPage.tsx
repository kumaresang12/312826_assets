import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
export default function RefreshPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const doRefresh = async () => {
      const rt = localStorage.getItem('refresh_token');
      if (!rt) {
        navigate('/login');
        return;
      }
      try {
        const res = await refresh_token({ refresh_token: rt });
        localStorage.setItem('access_token', res.access_token);
        localStorage.setItem('refresh_token', res.refresh_token);
        navigate('/dashboard');
      } catch (e) {
        setError((e as Error).message);
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
      }
    };
    doRefresh();
  }, [navigate]);
  if (error) return <div className="page-content">Error: {error}</div>;
  return <div className="page-content">Refreshing session...</div>;
}