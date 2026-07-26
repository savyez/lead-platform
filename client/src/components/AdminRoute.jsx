import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * AdminRoute Component
 * Restricts access strictly to users with the 'admin' role.
 * - Redirects unauthenticated users to /login
 * - Redirects non-admin users (members) to /leads
 */
export default function AdminRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '60vh',
                color: 'var(--text-secondary)'
            }}>
                Checking admin permissions...
            </div>
        );
    }

    // Redirect unauthenticated user to login
    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    // Redirect non-admin user (member) to leads dashboard
    if (user.role !== 'admin') {
        return <Navigate to="/leads" replace />;
    }

    return children;
}
