import React from 'react';
import { Navigate } from 'react-router-dom';
export default function CancelPage() {
  return <Navigate to="/requests" replace />;
}