import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_categories } from '../api-client';
import type { CategoryResponse } from '../types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const renderSubcategories = (subcategories: string[]) => {
    if (!subcategories || subcategories.length === 0) return 'None';
    return subcategories.slice(0, 3).join(', ') + (subcategories.length > 3 ? '...' : '');
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { 
      key: 'subcategories', 
      header: 'Subcategories',
      render: (value) => renderSubcategories(value as string[])
    },
  ];

  if (loading) return <div className="loading">Loading categories...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <p className="page-description">IT support ticket categories</p>
      </div>

      {categories.length === 0 ? (
        <div className="empty-state">
          <h3>No categories found</h3>
          <p>Categories help organize support requests</p>
        </div>
      ) : (
        <DataTable data={categories} columns={columns} />
      )}
    </div>
  );
}