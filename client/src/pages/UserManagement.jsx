import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/apiClient';
import { Shield, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notification, setNotification] = useState(null);

    const fetchUsersList = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.getUsers();
            setUsers(res.data.users || []);
        } catch (err) {
            setError(err.message || 'Failed to load users list');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsersList();
    }, [fetchUsersList]);

    const handleRoleChange = async (userId, targetRole) => {
        setNotification(null);
        try {
            const res = await api.updateUserRole(userId, targetRole);
            setNotification({
                message: res.message,
                admin: res.data.updated_by
            });
            fetchUsersList();
        } catch (err) {
            alert(err.message || 'Failed to update user role');
        }
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <Shield size={28} color="var(--role-admin-color)" /> User Role Management
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        Assign and manage user roles (Admin vs Member) across your organization
                    </p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={fetchUsersList}>
                    <RefreshCw size={14} /> Refresh List
                </button>
            </div>

            {notification && (
                <div className="alert alert-success" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
                    <CheckCircle2 size={20} />
                    <div>
                        <strong>{notification.message}</strong>
                        {notification.admin && (
                            <p style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>
                                Action executed by Admin: <strong>{notification.admin.name || notification.admin.email}</strong>
                            </p>
                        )}
                    </div>
                </div>
            )}

            {error && (
                <div className="alert alert-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-container">
                    <table className="custom-table">
                        <thead>
                            <tr>
                                <th>User ID</th>
                                <th>Name</th>
                                <th>Email Address</th>
                                <th>Current Role</th>
                                <th>Assign Role</th>
                                <th>Created Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                                        Loading user registry...
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                                        No users registered yet.
                                    </td>
                                </tr>
                            ) : (
                                users.map(u => (
                                    <tr key={u.id}>
                                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>#{u.id}</td>
                                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                                        <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                                        <td>
                                            <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-member'}`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td>
                                            <select
                                                className="form-select"
                                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.85rem' }}
                                                value={u.role}
                                                onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                            >
                                                <option value="member">Member</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </td>
                                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                            {new Date(u.created_at).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
