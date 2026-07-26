import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { Search, Filter, Plus, ChevronLeft, ChevronRight, Eye, UserCheck, Building2 } from 'lucide-react';

export default function LeadDashboard() {
    const { user } = useAuth();
    const [leads, setLeads] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
    const [statusFilter, setStatusFilter] = useState('');
    const [assignedFilter, setAssignedFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [usersList, setUsersList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Modal state for internal lead creation
    const [showModal, setShowModal] = useState(false);
    const [newName, setNewName] = useState('');
    const [newContact, setNewContact] = useState('');
    const [newStatus, setNewStatus] = useState('new');
    const [newAssigned, setNewAssigned] = useState('');

    const fetchLeads = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const params = {
                page: pagination.page,
                limit: pagination.limit
            };
            if (statusFilter) params.status = statusFilter;
            if (assignedFilter) params.assigned_to = assignedFilter;
            if (searchQuery.trim()) params.search = searchQuery.trim();

            const res = await api.getLeads(params);
            setLeads(res.data.leads || []);
            setPagination(res.data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
        } catch (err) {
            setError(err.message || 'Failed to load leads');
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, statusFilter, assignedFilter, searchQuery]);

    const fetchUsers = useCallback(async () => {
        try {
            if (user?.role === 'admin') {
                const res = await api.getUsers();
                setUsersList(res.data.users || []);
            }
        } catch {
            // Silently handle non-admin user list fetch error
        }
    }, [user]);

    useEffect(() => {
        fetchLeads();
    }, [fetchLeads]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPagination(prev => ({ ...prev, page: 1 }));
        fetchLeads();
    };

    const handleCreateLead = async (e) => {
        e.preventDefault();
        try {
            await api.createLead({
                name: newName,
                contact_info: newContact,
                status: newStatus,
                assigned_to: newAssigned ? parseInt(newAssigned, 10) : null
            });
            setShowModal(false);
            setNewName('');
            setNewContact('');
            setNewStatus('new');
            setNewAssigned('');
            fetchLeads();
        } catch (err) {
            alert(err.message || 'Failed to create lead');
        }
    };

    const getStatusBadge = (status) => {
        const cls = `badge badge-${status}`;
        return <span className={cls}>{status}</span>;
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '2rem',
                flexWrap: 'wrap',
                gap: '1rem'
            }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 700 }}>Lead Management</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        Track, assign, and manage pipeline leads across stages
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <Plus size={18} /> New Lead
                </button>
            </div>

            {/* Filters Header Bar */}
            <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ flex: '1 1 240px', position: 'relative' }}>
                        <input
                            type="text"
                            className="form-input"
                            style={{ width: '100%', paddingLeft: '2.5rem' }}
                            placeholder="Search by name or contact info..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <select
                            className="form-select"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPagination(prev => ({ ...prev, page: 1 }));
                            }}
                        >
                            <option value="">All Statuses</option>
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="qualified">Qualified</option>
                            <option value="closed">Closed</option>
                        </select>

                        <select
                            className="form-select"
                            value={assignedFilter}
                            onChange={(e) => {
                                setAssignedFilter(e.target.value);
                                setPagination(prev => ({ ...prev, page: 1 }));
                            }}
                        >
                            <option value="">All Assignments</option>
                            <option value="unassigned">Unassigned</option>
                            {user?.id && <option value={user.id}>Assigned to Me</option>}
                            {usersList.map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </select>

                        <button type="submit" className="btn btn-secondary">
                            <Filter size={16} /> Filter
                        </button>
                    </div>
                </form>
            </div>

            {error && (
                <div className="alert alert-error">
                    <span>{error}</span>
                </div>
            )}

            {/* Leads Table */}
            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-container">
                    <table className="custom-table">
                        <thead>
                            <tr>
                                <th>Lead Name</th>
                                <th>Contact Information</th>
                                <th>Status</th>
                                <th>Assigned User</th>
                                <th>Created Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                                        Loading leads data...
                                    </td>
                                </tr>
                            ) : leads.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                                        No leads found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                leads.map((lead) => (
                                    <tr key={lead.id}>
                                        <td style={{ fontWeight: 600 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <Building2 size={16} color="var(--accent-secondary)" />
                                                {lead.name}
                                            </div>
                                        </td>
                                        <td style={{ color: 'var(--text-secondary)' }}>{lead.contact_info}</td>
                                        <td>{getStatusBadge(lead.status)}</td>
                                        <td>
                                            {lead.assigned_to_name ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem' }}>
                                                    <UserCheck size={14} color="var(--accent-primary)" />
                                                    {lead.assigned_to_name}
                                                </span>
                                            ) : (
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Unassigned</span>
                                            )}
                                        </td>
                                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                            {new Date(lead.created_at).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <Link to={`/leads/${lead.id}`} className="btn btn-secondary btn-sm">
                                                <Eye size={14} /> View Details
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer */}
                {!loading && leads.length > 0 && (
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '1rem 1.5rem',
                        background: 'rgba(15, 23, 42, 0.4)',
                        borderTop: '1px solid var(--glass-border)'
                    }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            Showing {leads.length} of {pagination.total} leads (Page {pagination.page} of {pagination.totalPages})
                        </span>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                                className="btn btn-secondary btn-sm"
                                disabled={pagination.page <= 1}
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                            >
                                <ChevronLeft size={16} /> Prev
                            </button>
                            <button
                                className="btn btn-secondary btn-sm"
                                disabled={pagination.page >= pagination.totalPages}
                                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                            >
                                Next <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Lead Modal */}
            {showModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 200,
                    padding: '1rem'
                }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '480px' }}>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.25rem' }}>Create New Lead</h2>
                        <form onSubmit={handleCreateLead}>
                            <div className="form-group">
                                <label className="form-label">Lead Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Acme Industries"
                                    value={newName}
                                    onChange={e => setNewName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Contact Information</label>
                                <textarea
                                    className="form-textarea"
                                    placeholder="Email or phone number"
                                    value={newContact}
                                    onChange={e => setNewContact(e.target.value)}
                                    required
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label className="form-label">Initial Status</label>
                                    <select
                                        className="form-select"
                                        value={newStatus}
                                        onChange={e => setNewStatus(e.target.value)}
                                    >
                                        <option value="new">New</option>
                                        <option value="contacted">Contacted</option>
                                        <option value="qualified">Qualified</option>
                                        <option value="closed">Closed</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Assign To</label>
                                    <select
                                        className="form-select"
                                        value={newAssigned}
                                        onChange={e => setNewAssigned(e.target.value)}
                                    >
                                        <option value="">Unassigned</option>
                                        {user?.id && <option value={user.id}>Me ({user.name})</option>}
                                        {usersList.map(u => (
                                            <option key={u.id} value={u.id}>{u.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Create Lead
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
