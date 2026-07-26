import React, { useState } from 'react';
import { api } from '../api/apiClient';
import { Send, CheckCircle2, AlertCircle, Building2, Contact, RefreshCw } from 'lucide-react';

export default function PublicLeadCaptureForm({ 
    title = "Get in Touch", 
    description = "Submit your details to connect with our team. We'll be in touch shortly!",
    onSuccessCallback
}) {
    const [name, setName] = useState('');
    const [contactInfo, setContactInfo] = useState('');
    const [success, setSuccess] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess(false);
        setLoading(true);

        try {
            const res = await api.publicCaptureLead(name, contactInfo);
            setSuccess(true);
            setSubmittedData(res.data?.lead || { name, contact_info: contactInfo });
            setName('');
            setContactInfo('');
            if (onSuccessCallback) {
                onSuccessCallback(res.data?.lead);
            }
        } catch (err) {
            setError(err.message || 'Failed to submit lead request. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setSuccess(false);
        setSubmittedData(null);
        setError('');
    };

    return (
        <div className="glass-card" style={{ width: '100%', maxWidth: '520px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
                <div style={{
                    display: 'inline-flex',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--accent-gradient)',
                    color: '#fff',
                    marginBottom: '1rem',
                    boxShadow: 'var(--accent-glow)'
                }}>
                    <Send size={28} />
                </div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>{title}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                    {description}
                </p>
            </div>

            {success ? (
                <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                    <div className="alert alert-success" style={{ padding: '1.25rem', flexDirection: 'column', textAlign: 'center', marginBottom: '1.5rem' }}>
                        <CheckCircle2 size={36} color="#34d399" style={{ margin: '0 auto 0.5rem auto' }} />
                        <strong style={{ fontSize: '1.1rem' }}>Thank You! Lead Captured Successfully.</strong>
                        <p style={{ fontSize: '0.85rem', marginTop: '0.35rem', opacity: 0.9 }}>
                            We have received the inquiry for <strong>{submittedData?.name}</strong>. Our team will review your contact info and follow up soon.
                        </p>
                    </div>
                    <button onClick={handleReset} className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
                        <RefreshCw size={14} /> Submit Another Lead
                    </button>
                </div>
            ) : (
                <>
                    {error && (
                        <div className="alert alert-error">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="public-lead-name">
                                Lead / Organization Name <span style={{ color: '#f87171' }}>*</span>
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    id="public-lead-name"
                                    type="text"
                                    className="form-input"
                                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                                    placeholder="e.g. Acme Corp or Jane Smith"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                                <Building2 size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="public-contact-info">
                                Contact Information (Email / Phone) <span style={{ color: '#f87171' }}>*</span>
                            </label>
                            <div style={{ position: 'relative' }}>
                                <textarea
                                    id="public-contact-info"
                                    className="form-textarea"
                                    style={{ width: '100%', paddingLeft: '2.5rem', minHeight: '95px' }}
                                    placeholder="Email: contact@acme.com | Phone: +1 (555) 019-2834"
                                    value={contactInfo}
                                    onChange={(e) => setContactInfo(e.target.value)}
                                    required
                                />
                                <Contact size={18} style={{ position: 'absolute', left: '0.85rem', top: '1.1rem', color: 'var(--text-muted)' }} />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{ width: '100%', marginTop: '0.75rem', padding: '0.85rem' }}
                            disabled={loading}
                        >
                            {loading ? 'Submitting Request...' : 'Submit Request'}
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}
