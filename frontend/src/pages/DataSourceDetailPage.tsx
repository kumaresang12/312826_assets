import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_data_source, test_data_source_connection, sync_data_source } from '../api-client';
import type { DataSourceResponse, ConnectionTestResponse } from '../types';
export default function DataSourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [dataSource, setDataSource] = useState<DataSourceResponse | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { setDataSource(await get_data_source(id)); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleTest = async () => {
    if (!id) return;
    setTesting(true);
    try { setTestResult(await test_data_source_connection(id)); }
    catch (e) { setError((e as Error).message); }
    finally { setTesting(false); }
  };
  const handleSync = async () => {
    if (!id) return;
    setSyncing(true);
    try {
      const updated = await sync_data_source(id);
      setDataSource(updated);
    } catch (e) { setError((e as Error).message); }
    finally { setSyncing(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!dataSource) return <div className="error">Data source not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{dataSource.name}</h1>
        </div>
        <div className="btn-group">
          <button className="btn btn-secondary" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : 'Test Connection'}</button>
          <button className="btn btn-primary" onClick={handleSync} disabled={syncing}>{syncing ? 'Syncing...' : 'Sync Now'}</button>
        </div>
      </div>
      {testResult && (
        <div className={`alert alert-${testResult.success ? 'success' : 'error'}`}>
          {testResult.success ? 'Connection successful' : `Connection failed: ${testResult.message || 'Unknown error'}`}
        </div>
      )}
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Type:</span><span className="tag">{dataSource.source_type}</span></div>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${dataSource.status}`}>{dataSource.status}</span></div>
          <div className="detail-row"><span>Last Sync:</span><span>{dataSource.last_sync_at ? new Date(dataSource.last_sync_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span>Record Count:</span><span>{dataSource.records_count}</span></div>
        </div>
      </div>
    </>
  );
}