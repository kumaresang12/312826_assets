import React from 'react';
import { useNavigate } from 'react-router-dom';
export default function ValidatePhonePage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <p>Phone validation is performed inline within profile forms.</p>
      <button className="btn btn-primary" onClick={() => navigate('/profiles')}>Go to Profiles</button>
    </div>
  );
}