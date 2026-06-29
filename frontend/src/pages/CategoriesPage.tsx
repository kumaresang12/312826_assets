import { useState, useEffect } from 'react';
import { list_categories } from '../api-client';
import type { CategoryResponse } from '../types';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await list_categories();
        setCategories(data.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="card">Loading categories...</div>;
  if (error) return <div className="card" style={{ color: 'var(--accent)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
      </div>
      <div className="grid grid-4">
        {categories.map((cat) => (
          <div key={cat.id} className="card">
            <h3>{cat.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>{cat.description}</p>
            <p style={{ marginTop: '8px', fontWeight: 600 }}>{cat.product_count} products</p>
          </div>
        ))}
      </div>
    </div>
  );
}