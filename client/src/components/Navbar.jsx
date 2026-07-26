import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Users, Layers, LogOut, Send, UserCheck } from 'lucide-react';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path;

    return (
        <header style={{
            background: 'var(--glass-bg)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid var(--glass-border)',
            position: 'sticky',
            top: 0,
            zIndex: 100
        }}>
            <div style={{
                maxWidth: '1200px',
                margin: '0 auto',
                padding: '0.85rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
            }}>
                <Link to={user ? "/leads" : "/login"} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div style={{
                        background: 'var(--accent-gradient)',
                        padding: '0.4rem 0.55rem',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: 'var(--accent-glow)'
                    }}>
                        <Layers size={20} color="#fff" />
                    </div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                        Lead<span className="gradient-text">Pulse</span>
                    </span>
                </Link>

                <nav style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <Link to="/leads/capture" style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontSize: '0.875rem',
                        fontWeight: 500,
                        color: isActive('/leads/capture') ? 'var(--text-primary)' : 'var(--text-secondary)',
                        transition: 'var(--transition)'
                    }}>
                        <Send size={16} /> Capture Lead
                    </Link>

                    {user && (
                        <>
                            <Link to="/leads" style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                color: isActive('/leads') ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                transition: 'var(--transition)'
                            }}>
                                <Layers size={16} /> Leads
                            </Link>

                            {user.role === 'admin' && (
                                <Link to="/admin/users" style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 500,
                                    color: isActive('/admin/users') ? 'var(--role-admin-color)' : 'var(--text-secondary)',
                                    transition: 'var(--transition)'
                                }}>
                                    <Shield size={16} /> User Roles
                                </Link>
                            )}
                        </>
                    )}
                </nav>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {user ? (
                        <>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                background: 'rgba(15, 23, 42, 0.6)',
                                padding: '0.35rem 0.75rem',
                                borderRadius: 'var(--radius-full)',
                                border: '1px solid var(--glass-border)'
                            }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.name}</span>
                                <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-member'}`}>
                                    {user.role}
                                </span>
                            </div>
                            <button onClick={handleLogout} className="btn btn-secondary btn-sm" title="Log out">
                                <LogOut size={16} /> Logout
                            </button>
                        </>
                    ) : (
                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
                            <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
