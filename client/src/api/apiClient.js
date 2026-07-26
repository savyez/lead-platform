import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Create Axios Instance with Base URL & Credentials
export const apiClient = axios.create({
    baseURL: BASE_URL,
    withCredentials: true, // Automatically includes HTTP-only auth cookies
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request Interceptor: Automatically attaches Auth Token to every request if available
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor: Handles Global 401 (Unauthorized) Redirects
apiClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const status = error.response?.status;
        const message = error.response?.data?.message || error.message || 'An error occurred';

        // Global 401 Unauthorized handling
        if (status === 401) {
            const currentPath = window.location.pathname;
            // Avoid redirect loops on public or auth pages
            if (!['/login', '/register', '/leads/capture'].includes(currentPath)) {
                localStorage.removeItem('token');
                sessionStorage.removeItem('token');
                window.location.href = '/login';
            }
        }

        const normalizedError = new Error(message);
        normalizedError.status = status;
        normalizedError.data = error.response?.data;
        return Promise.reject(normalizedError);
    }
);

// Export API Methods
export const api = {
    // Auth APIs
    register: (name, email, password) => 
        apiClient.post('/auth/register', { name, email, password }),

    login: (email, password) => 
        apiClient.post('/auth/login', { email, password }),

    logout: () => 
        apiClient.post('/auth/logout'),

    getCurrentUser: () => 
        apiClient.get('/auth/me'),

    // User / Admin APIs
    getUsers: () => 
        apiClient.get('/users'),

    updateUserRole: (userId, role) => 
        apiClient.patch(`/users/${userId}/role`, { role }),

    // Lead APIs
    publicCaptureLead: (name, contact_info) => 
        apiClient.post('/leads/capture', { name, contact_info }),

    getLeads: (params = {}) => 
        apiClient.get('/leads', { params }),

    getLeadById: (id) => 
        apiClient.get(`/leads/${id}`),

    createLead: (leadData) => 
        apiClient.post('/leads', leadData),

    updateLead: (id, updates) => 
        apiClient.patch(`/leads/${id}`, updates),

    updateLeadStatus: (id, status) => 
        apiClient.patch(`/leads/${id}/status`, { status }),

    assignLead: (id, assigned_to) => 
        apiClient.patch(`/leads/${id}/assign`, { assigned_to }),

    deleteLead: (id) => 
        apiClient.delete(`/leads/${id}`),

    // Lead Notes & Activity APIs
    addLeadNote: (id, content) => 
        apiClient.post(`/leads/${id}/notes`, { content }),

    getLeadNotes: (id) => 
        apiClient.get(`/leads/${id}/notes`),

    getLeadActivity: (id) => 
        apiClient.get(`/leads/${id}/activity`)
};
