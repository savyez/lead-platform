import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, MessageSquare, History, CheckCircle, Send, AlertCircle, Building2 } from 'lucide-react';

export default function LeadDetail() {
    const { id } = useParams();
    const { user } = useAuth();

    const [lead, setLead] = useState(null);
    const [notes, setNotes] = useState([]);
    const [activity, setActivity] = useState([]);
    const [usersList, setUsersList] = useState([]);
    const [newNote, setNewNote] = useState('');
    const [selectedAssignee, setSelectedAssignee] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submittingNote, setSubmittingNote] = useState(false);

    const loadLeadData = useCallback(async () => {
        try {
            const res = await api.getLeadById(id);
            setLead(res.data.lead);
            setNotes(res.data.notes || []);
            setActivity(res.data.activity || []);
            setSelectedAssignee(res.data.lead.assigned_to || '');
        } catch (err) {
            setError(err.message || 'Failed to load lead details');
        } finally {
            setLoading(false);
        }
    }, [id]);

    const loadUsers = useCallback(async () => {
        try {
            if (user?.role === 'admin') {
                const res = await api.getUsers();
                setUsersList(res.data.users || []);
            }
        } catch {
            // ignore non-admin fetch error
        }
    }, [user]);

    useEffect(() => {
        loadLeadData();
    }, [loadLeadData]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleStatusChange = async (newStatus) => {
        try {
            await api.updateLeadStatus(id, newStatus);
            loadLeadData();
        } catch (err) {
            alert(err.message || 'Failed to update status');
        }
    };

    const handleAssignChange = async (e) => {
        const value = e.target.value;
        const assigneeId = value === '' ? null : parseInt(value, 10);
        setSelectedAssignee(value);

        try {
            await api.assignLead(id, assigneeId);
            loadLeadData();
        } catch (err) {
            alert(err.message || 'Failed to reassign lead');
        }
    };

    const handleAddNote = async (e) => {
        e.preventDefault();
        if (!newNote.trim()) return;

        setSubmittingNote(true);
        try {
            await api.addLeadNote(id, newNote.trim());
            setNewNote('');
            loadLeadData();
        } catch (err) {
            alert(err.message || 'Failed to add note');
        } finally {
            setSubmittingNote(false);
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
                Loading lead details...
            </div>
        );
    }

    if (error || !lead) {
        return (
            <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1.5rem' }}>
                <div className="alert alert-error">
                    <AlertCircle size={18} />
                    <span>{error || 'Lead not found'}</span>
                </div>
                <Link to="/leads" className="btn btn-secondary">
                    <ArrowLeft size={16} /> Back to Leads
                </Link>
            </div>
        );
    }

    const statuses = ['new', 'contacted', 'qualified', 'closed'];

    return (
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
            <Link to="/leads" style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem',
                marginBottom: '1.5rem'
            }}>
                <ArrowLeft size={16} /> Back to Leads Dashboard
            </Link>

            {/* Header / Info Section */}
            <div className="glass-card" style={{ marginBottom: '2rem' }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '1.5rem'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <Building2 size={24} color="var(--accent-secondary)" />
                            <h1 style={{ fontSize: '1.85rem', fontWeight: 700 }}>{lead.name}</h1>
                            <span className={`badge badge-${lead.status}`}>{lead.status}</span>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{lead.contact_info}</p>
                    </div>

                    {/* Reassign Selector */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '200px' }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                            ASSIGNED TO
                        </label>
                        <select
                            className="form-select"
                            value={selectedAssignee}
                            onChange={handleAssignChange}
                        >
                            <option value="">Unassigned</option>
                            {user?.id && <option value={user.id}>Me ({user.name})</option>}
                            {usersList.map(u => (
                                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Status Stage Stepper */}
                <div style={{ marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.75rem' }}>
                        UPDATE PIPELINE STAGE
                    </label>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {statuses.map(st => (
                            <button
                                key={st}
                                onClick={() => handleStatusChange(st)}
                                className={`btn ${lead.status === st ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                                style={{ textTransform: 'capitalize' }}
                            >
                                {lead.status === st && <CheckCircle size={14} />}
                                {st}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Grid for Notes & Activity Log */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                {/* Notes Column */}
                <div className="glass-card">
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <MessageSquare size={18} color="var(--accent-primary)" /> Lead Notes ({notes.length})
                    </h2>

                    {/* Add Note Form */}
                    <form onSubmit={handleAddNote} style={{ marginBottom: '1.5rem' }}>
                        <textarea
                            className="form-textarea"
                            style={{ width: '100%', minHeight: '80px', marginBottom: '0.75rem' }}
                            placeholder="Add a new note..."
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            required
                        />
                        <button type="submit" className="btn btn-primary btn-sm" disabled={submittingNote}>
                            <Send size={14} /> {submittingNote ? 'Adding...' : 'Post Note'}
                        </button>
                    </form>

                    {/* Notes List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '400px', overflowY: 'auto' }}>
                        {notes.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem' }}>
                                No notes added yet.
                            </p>
                        ) : (
                            notes.map(n => (
                                <div key={n.id} style={{
                                    background: 'rgba(15, 23, 42, 0.5)',
                                    border: '1px solid var(--glass-border)',
                                    borderRadius: 'var(--radius-md)',
                                    padding: '0.85rem'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.8rem' }}>
                                        <span style={{ fontWeight: 600, color: 'var(--accent-secondary)' }}>{n.author_name}</span>
                                        <span style={{ color: 'var(--text-muted)' }}>{new Date(n.created_at).toLocaleString()}</span>
                                    </div>
                                    <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{n.content}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Activity Log Column */}
                <div className="glass-card">
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <History size={18} color="var(--accent-secondary)" /> Activity History ({activity.length})
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '480px', overflowY: 'auto' }}>
                        {activity.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem' }}>
                                No activity recorded yet.
                            </p>
                        ) : (
                            activity.map(act => (
                                <div key={act.id} style={{
                                    display: 'flex',
                                    gap: '0.75rem',
                                    padding: '0.75rem',
                                    borderLeft: '2px solid var(--accent-primary)',
                                    background: 'rgba(15, 23, 42, 0.4)',
                                    borderRadius: '0 var(--radius-md) var(--radius-md) 0'
                                }}>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{act.action}</p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                                            <span>By: <strong>{act.performed_by_name}</strong></span>
                                            <span>{new Date(act.created_at).toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
