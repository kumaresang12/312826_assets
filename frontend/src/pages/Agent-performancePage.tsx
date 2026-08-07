import { useState, useEffect } from 'react';
import { get_agent_performance } from '../api-client';
import type { AgentPerformance } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AgentPerformancePage() {
  const [data, setData] = useState<AgentPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_agent_performance();
        setData(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const columns: Column<AgentPerformance>[] = [
    { key: 'agent_name', header: 'Agent Name' },
    { key: 'assigned_count', header: 'Assigned' },
    { key: 'resolved_count', header: 'Resolved' },
    { key: 'avg_resolution_time_hours', header: 'Avg Time', render: v => `${Number(v).toFixed(1)}h` },
    { key: 'sla_compliance_rate', header: 'SLA %', render: v => `${(Number(v) * 100).toFixed(1)}%` },
    { key: 'customer_rating', header: 'Rating', render: v => v !== null ? `${Number(v).toFixed(1)}★` : '-' }
  ];
  return (
    <div>
      <h1 className="page-title">Agent Performance</h1>
      <div className="card">
        <DataTable data={data} columns={columns} loading={loading} />
      </div>
    </div>
  );
}