import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sync_data_source } from '../api-client';
export default function SyncPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (id) {
      sync_data_source(id).then(() => navigate(`/data-sources/${id}`)).catch(() => navigate(`/data-sources/${id}`));
    }
  }, [id, navigate]);
  return <div className="page-content"><div className="card"><div className="card-body">Starting sync...</div></div></div>;
}