import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { 
    Search, Filter, Plus, ChevronLeft, ChevronRight, Eye, UserCheck, Building2, 
    LayoutGrid, Table, ArrowUpDown, ArrowUp, ArrowDown, ChevronRight as ChevronRightIcon 
} from 'lucide-react';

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

    // View mode: 'table' or 'kanban'
    const [viewMode, setViewMode] = useState('kanban');

    // Sorting state for Data Table
    const [sortField, setSortField] = useState('created_at');
    const [sortDirection, setSortDirection] = useState('desc');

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

    const handleQuickStatusChange = async (leadId, targetStatus) => {
        try {
            await api.updateLeadStatus(leadId, targetStatus);
            fetchLeads();
        } catch (err) {
            alert(err.message || 'Failed to update lead stage');
        }
    };

    // Sorting logic for client-side column header sorting
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const sortedLeads = [...leads].sort((a, b) => {
        let aVal = a[sortField] || '';
        let bVal = b[sortField] || '';

        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();

        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });

    const getSortIcon = (field) => {
        if (sortField !== field) return <ArrowUpDown size={14} style={{ opacity: 0.4 }} />;
        return sortDirection === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
    };

    const getStatusBadge = (status) => {
        return <span className={`badge badge-${status}`}>{status}</span>;
    };

    const stages = [
        { id: 'new', label: 'New Leads', color: 'var(--status-new-color)' },
        { id: 'contacted', label: 'Contacted', color: 'var(--status-contacted-color)' },
        { id: 'qualified', label: 'Qualified', color: 'var(--status-qualified-color)' },
        { id: 'closed', label: 'Closed / Won', color: 'var(--status-closed-color)' }
    ];

    return (
        <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '2rem 1.5rem' }}>
            {/* Title & Top Action Bar */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.75rem',
                flexWrap: 'wrap',
                gap: '1rem'
            }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 700 }}>Sales Pipeline Board</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        Manage sales stages, sort records, and track pipeline metrics
                    </p>
                </div>
                
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    {/* View Switcher Toggle */}
                    <div style={{
                        display: 'flex',
                        background: 'rgba(15, 23, 42, 0.6)',
                        padding: '0.25rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--glass-border)'
                    }}>
                        <button
                            className={`btn btn-sm ${viewMode === 'kanban' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setViewMode('kanban')}
                            style={{ padding: '0.35rem 0.75rem' }}
                        >
                            <LayoutGrid size={16} /> Kanban
                        </button>
                        <button
                            className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setViewMode('table')}
                            style={{ padding: '0.35rem 0.75rem' }}
                        >
                            <Table size={16} /> Table
                        </button>
                    </div>

                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={18} /> New Lead
                    </button>
                </div>
            </div>

            {/* Filter & Search Header Controls */}
            <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ flex: '1 1 240px', position: 'relative' }}>
                        <input
                            type="text"
                            className="form-input"
                            style={{ width: '100%', paddingLeft: '2.5rem' }}
                            placeholder="Search lead name or contact..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <select
                            className="form-select"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPagination(prev => ({ ...prev, page: 1 }));
                            }}
                        >
                            <option value="">All Pipeline Stages</option>
                            <option value="new">New Stage</option>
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
                            <option value="">All Assignees</option>
                            <option value="unassigned">Unassigned</option>
                            {user?.id && <option value={user.id}>Assigned to Me</option>}
                            {usersList.map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </select>

                        <select
                            className="form-select"
                            value={pagination.limit}
                            onChange={(e) => {
                                setPagination(prev => ({ ...prev, limit: parseInt(e.target.value, 10), page: 1 }));
                            }}
                        >
                            <option value={10}>10 per page</option>
                            <option value={25}>25 per page</option>
                            <option value={50}>50 per page</option>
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

            {/* VIEW MODE 1: KANBAN BOARD */}
            {viewMode === 'kanban' && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '1.25rem',
                    alignItems: 'start'
                }}>
                    {stages.map(stage => {
                        const stageLeads = sortedLeads.filter(l => l.status === stage.id);

                        return (
                            <div key={stage.id} className="glass-card" style={{ padding: '1rem', minHeight: '400px' }}>
                                {/* Column Header */}
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    paddingBottom: '0.85rem',
                                    marginBottom: '1rem',
                                    borderBottom: `2px solid ${stage.color}`
                                }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: stage.color }}>
                                        {stage.label}
                                    </span>
                                    <span style={{
                                        background: 'rgba(15, 23, 42, 0.6)',
                                        padding: '0.15rem 0.6rem',
                                        borderRadius: 'var(--radius-full)',
                                        fontSize: '0.8rem',
                                        fontWeight: 600
                                    }}>
                                        {stageLeads.length}
                                    </span>
                                </div>

                                {/* Column Cards */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                    {loading ? (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                                            Loading stage leads...
                                        </p>
                                    ) : stageLeads.length === 0 ? (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                                            No leads in {stage.label}
                                        </p>
                                    ) : (
                                        stageLeads.map(lead => (
                                            <div key={lead.id} style={{
                                                background: 'rgba(15, 23, 42, 0.6)',
                                                border: '1px solid var(--glass-border)',
                                                borderRadius: 'var(--radius-md)',
                                                padding: '1rem',
                                                transition: 'var(--transition)'
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{lead.name}</h3>
                                                    <Link to={`/leads/${lead.id}`} title="View Details">
                                                        <Eye size={16} color="var(--accent-secondary)" />
                                                    </Link>
                                                </div>

                                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                                                    {lead.contact_info}
                                                </p>

                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                                                    {lead.assigned_to_name ? (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-primary)' }}>
                                                            <UserCheck size={13} /> {lead.assigned_to_name}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                                                    )}

                                                    {/* Quick Stage Transition Dropdown */}
                                                    <select
                                                        value={lead.status}
                                                        onChange={(e) => handleQuickStatusChange(lead.id, e.target.value)}
                                                        style={{
                                                            background: 'rgba(30, 41, 59, 0.8)',
                                                            border: '1px solid var(--glass-border)',
                                                            color: 'var(--text-primary)',
                                                            borderRadius: 'var(--radius-sm)',
                                                            fontSize: '0.75rem',
                                                            padding: '0.2rem 0.4rem'
                                                        }}
                                                    >
                                                        <option value="new">New</option>
                                                        <option value="contacted">Contacted</option>
                                                        <option value="qualified">Qualified</option>
                                                        <option value="closed">Closed</option>
                                                    </select>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* VIEW MODE 2: SORTABLE DATA TABLE */}
            {viewMode === 'table' && (
                <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="table-container">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            Lead Name {getSortIcon('name')}
                                        </div>
                                    </th>
                                    <th>Contact Information</th>
                                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            Status Stage {getSortIcon('status')}
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('assigned_to_name')} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            Assigned User {getSortIcon('assigned_to_name')}
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('created_at')} style={{ cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            Created Date {getSortIcon('created_at')}
                                        </div>
                                    </th>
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
                                ) : sortedLeads.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                                            No leads found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    sortedLeads.map((lead) => (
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
                </div>
            )}

            {/* Pagination Controls */}
            {!loading && leads.length > 0 && (
                <div className="glass-card" style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '1.25rem',
                    padding: '0.85rem 1.25rem'
                }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Showing <strong>{leads.length}</strong> of <strong>{pagination.total}</strong> total leads (Page {pagination.page} of {pagination.totalPages})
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
                            Next <ChevronRightIcon size={16} />
                        </button>
                    </div>
                </div>
            )}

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
