import React from 'react';
import PublicLeadCaptureForm from '../components/PublicLeadCaptureForm';

export default function PublicCapture() {
    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: 'calc(100vh - 120px)',
            padding: '2rem 1.5rem'
        }}>
            <PublicLeadCaptureForm />
        </div>
    );
}
