import React from 'react';
import { Navigate } from 'react-router-dom';
export default function RejectPage() {
  return <Navigate to="/approvals" replace />;
}