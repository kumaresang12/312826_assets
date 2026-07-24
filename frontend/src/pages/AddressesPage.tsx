import { useState, useEffect } from 'react';
import { get_user_addresses } from '../api-client';
import DataTable from '../components/DataTable';
import type { AddressResponse } from '../types';

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState<string>('');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('userId');
    if (id) {
      setUserId(id);
      loadAddresses(id);
    } else {
      setError('User ID is required');
      setLoading(false);
    }
  }, []);

  const loadAddresses = async (id: string) => {
    try {
      const data = await get_user_addresses(id);
      setAddresses(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { key: 'street_address' as keyof AddressResponse, header: 'Street Address' },
    { key: 'city' as keyof AddressResponse, header: 'City' },
    { key: 'state_province' as keyof AddressResponse, header: 'State/Province' },
    { key: 'postal_code' as keyof AddressResponse, header: 'Postal Code' },
    { key: 'country' as keyof AddressResponse, header: 'Country' },
    {
      key: 'address_type' as keyof AddressResponse,
      header: 'Type',
      render: (value: AddressResponse[keyof AddressResponse]) => (
        <span className="status-pill status-verified">
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    {
      key: 'created_at' as keyof AddressResponse,
      header: 'Created',
      render: (value: AddressResponse[keyof AddressResponse]) => 
        new Date(String(value)).toLocaleDateString()
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading addresses...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>User Addresses</h1>
        <p>Manage addresses for user</p>
      </div>

      {error && (
        <div className="card">
          <div className="form-error">{error}</div>
        </div>
      )}

      <div className="card">
        <DataTable data={addresses} columns={columns} />
      </div>
    </div>
  );
}