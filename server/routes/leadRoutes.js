import express from 'express';
import { 
    createLead, 
    getAllLeads, 
    getLeadById, 
    updateLead, 
    deleteLead, 
    addLeadNote, 
    getLeadNotes, 
    logLeadActivity, 
    getLeadActivity,
    findUserById 
} from '../db.js';
import { isAuthenticated, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();
const VALID_STATUSES = ['new', 'contacted', 'qualified', 'closed'];

// 1. PUBLIC CAPTURE: POST /api/leads/capture (Unauthenticated)
router.post('/capture', async (req, res) => {
    try {
        const { name, contact_info } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Lead name is required'
            });
        }

        if (!contact_info || typeof contact_info !== 'string' || !contact_info.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Contact information is required'
            });
        }

        // Publicly captured lead always initializes with 'new' status and null assignment
        const lead = await createLead(name.trim(), contact_info.trim(), 'new', null);

        res.status(201).json({
            status: 'success',
            message: 'Lead captured successfully',
            data: { lead }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 2. GET /api/leads — List all leads with pagination & filtering (Authenticated)
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const { status, assigned_to, search, limit, offset, page } = req.query;
        const filters = {};

        if (status) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({
                    status: 'error',
                    message: `Invalid status filter. Allowed values: ${VALID_STATUSES.join(', ')}`
                });
            }
            filters.status = status;
        }

        if (assigned_to) {
            if (assigned_to === 'unassigned') {
                filters.assigned_to = 'unassigned';
            } else {
                const parsedAssignedTo = parseInt(assigned_to, 10);
                if (isNaN(parsedAssignedTo)) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Invalid assigned_to user ID'
                    });
                }
                filters.assigned_to = parsedAssignedTo;
            }
        }

        if (search && typeof search === 'string') {
            filters.search = search.trim();
        }

        // Pagination calculations
        const parsedLimit = parseInt(limit, 10);
        const limitValue = !isNaN(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 10;

        let offsetValue = 0;
        if (offset !== undefined) {
            const parsedOffset = parseInt(offset, 10);
            if (!isNaN(parsedOffset) && parsedOffset >= 0) {
                offsetValue = parsedOffset;
            }
        } else if (page !== undefined) {
            const parsedPage = parseInt(page, 10);
            if (!isNaN(parsedPage) && parsedPage > 0) {
                offsetValue = (parsedPage - 1) * limitValue;
            }
        }

        filters.limit = limitValue;
        filters.offset = offsetValue;

        const { leads, total } = await getAllLeads(filters);
        const currentPage = Math.floor(offsetValue / limitValue) + 1;
        const totalPages = Math.ceil(total / limitValue) || 1;

        res.status(200).json({
            status: 'success',
            data: {
                leads,
                pagination: {
                    total,
                    count: leads.length,
                    limit: limitValue,
                    offset: offsetValue,
                    page: currentPage,
                    totalPages
                }
            }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 3. GET /api/leads/:id — Get lead details (Authenticated)
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const lead = await getLeadById(leadId);
        if (!lead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const notes = await getLeadNotes(leadId);
        const activity = await getLeadActivity(leadId);

        res.status(200).json({
            status: 'success',
            data: { lead, notes, activity }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 4. POST /api/leads — Internal creation of lead (Authenticated)
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { name, contact_info, status = 'new', assigned_to = null } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Lead name is required'
            });
        }

        if (!contact_info || typeof contact_info !== 'string' || !contact_info.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Contact information is required'
            });
        }

        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}`
            });
        }

        if (assigned_to !== null) {
            const targetUser = await findUserById(assigned_to);
            if (!targetUser) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Assigned user does not exist'
                });
            }
        }

        const lead = await createLead(name.trim(), contact_info.trim(), status, assigned_to);
        await logLeadActivity(lead.id, `Lead created with status '${status}'`, req.user.id);

        res.status(201).json({
            status: 'success',
            message: 'Lead created successfully',
            data: { lead }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 5. PUT / PATCH /api/leads/:id — Update lead details, status or assignment (Authenticated)
const handleUpdateLead = async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const { name, contact_info, status, assigned_to } = req.body;
        const updates = {};
        const changes = [];

        if (name !== undefined) {
            if (!name || typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Name cannot be empty'
                });
            }
            if (name.trim() !== existingLead.name) {
                updates.name = name.trim();
                changes.push(`Name changed to '${name.trim()}'`);
            }
        }

        if (contact_info !== undefined) {
            if (!contact_info || typeof contact_info !== 'string' || !contact_info.trim()) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Contact info cannot be empty'
                });
            }
            if (contact_info.trim() !== existingLead.contact_info) {
                updates.contact_info = contact_info.trim();
                changes.push('Contact information updated');
            }
        }

        if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({
                    status: 'error',
                    message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}`
                });
            }
            if (status !== existingLead.status) {
                updates.status = status;
                changes.push(`Status changed from '${existingLead.status}' to '${status}'`);
            }
        }

        if (assigned_to !== undefined) {
            if (assigned_to !== null) {
                const targetUser = await findUserById(assigned_to);
                if (!targetUser) {
                    return res.status(400).json({
                        status: 'error',
                        message: 'Assigned user does not exist'
                    });
                }
                if (assigned_to !== existingLead.assigned_to) {
                    updates.assigned_to = assigned_to;
                    changes.push(`Assigned to user '${targetUser.name}' (ID: ${assigned_to})`);
                }
            } else if (existingLead.assigned_to !== null) {
                updates.assigned_to = null;
                changes.push('Assignment removed');
            }
        }

        const updatedLead = await updateLead(leadId, updates);

        // Activity log automatically generated for any PUT/PATCH request
        const actionText = changes.length > 0 ? changes.join('; ') : `Lead updated via ${req.method}`;
        await logLeadActivity(leadId, actionText, req.user.id);

        res.status(200).json({
            status: 'success',
            message: 'Lead updated successfully',
            data: { lead: updatedLead }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
};

router.put('/:id', isAuthenticated, handleUpdateLead);
router.patch('/:id', isAuthenticated, handleUpdateLead);

// 5a. PUT / PATCH /api/leads/:id/status — Dedicated endpoint to update lead status (Authenticated)
const handleStatusUpdate = async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const { status } = req.body;
        if (!status || !VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: `Status is required and must be one of: ${VALID_STATUSES.join(', ')}`
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const updatedLead = await updateLead(leadId, { status });

        // Activity log automatically generated
        const actionText = existingLead.status !== status 
            ? `Status updated from '${existingLead.status}' to '${status}'`
            : `Status re-confirmed as '${status}'`;

        await logLeadActivity(leadId, actionText, req.user.id);

        res.status(200).json({
            status: 'success',
            message: `Lead status updated to '${status}'`,
            data: { lead: updatedLead }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
};

router.put('/:id/status', isAuthenticated, handleStatusUpdate);
router.patch('/:id/status', isAuthenticated, handleStatusUpdate);

// 5b. PUT / PATCH /api/leads/:id/assign (and /reassign) — Dedicated endpoint to assign/reassign lead (Authenticated)
const handleAssignLead = async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const { assigned_to } = req.body;
        if (assigned_to === undefined) {
            return res.status(400).json({
                status: 'error',
                message: 'assigned_to parameter is required (user ID or null)'
            });
        }

        let targetUser = null;
        if (assigned_to !== null) {
            const parsedUserId = parseInt(assigned_to, 10);
            if (isNaN(parsedUserId)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid assigned_to user ID'
                });
            }
            targetUser = await findUserById(parsedUserId);
            if (!targetUser) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Assigned user does not exist'
                });
            }
        }

        const newAssignedTo = targetUser ? targetUser.id : null;
        const updatedLead = await updateLead(leadId, { assigned_to: newAssignedTo });

        const logMessage = targetUser 
            ? `Lead reassigned to '${targetUser.name}' (ID: ${targetUser.id})`
            : 'Lead unassigned';

        // Activity log automatically generated
        await logLeadActivity(leadId, logMessage, req.user.id);

        res.status(200).json({
            status: 'success',
            message: logMessage,
            data: { lead: updatedLead }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
};

router.put('/:id/assign', isAuthenticated, handleAssignLead);
router.patch('/:id/assign', isAuthenticated, handleAssignLead);
router.put('/:id/reassign', isAuthenticated, handleAssignLead);
router.patch('/:id/reassign', isAuthenticated, handleAssignLead);

// 6. DELETE /api/leads/:id — Delete lead (Admin Only)
router.delete('/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        await deleteLead(leadId);

        res.status(200).json({
            status: 'success',
            message: 'Lead deleted successfully'
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 7. POST /api/leads/:id/notes — Add note to lead (Authenticated)
router.post('/:id/notes', isAuthenticated, async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const { content } = req.body;
        if (!content || typeof content !== 'string' || !content.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Note content is required'
            });
        }

        const note = await addLeadNote(leadId, req.user.id, content.trim());
        await logLeadActivity(leadId, 'Added a new note', req.user.id);

        res.status(201).json({
            status: 'success',
            message: 'Note added successfully',
            data: { note }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 8. GET /api/leads/:id/notes — Get notes for lead (Authenticated)
router.get('/:id/notes', isAuthenticated, async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const notes = await getLeadNotes(leadId);

        res.status(200).json({
            status: 'success',
            data: { notes }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// 9. GET /api/leads/:id/activity — Get activity log for lead (Authenticated)
router.get('/:id/activity', isAuthenticated, async (req, res) => {
    try {
        const leadId = parseInt(req.params.id, 10);
        if (isNaN(leadId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid lead ID'
            });
        }

        const existingLead = await getLeadById(leadId);
        if (!existingLead) {
            return res.status(404).json({
                status: 'error',
                message: 'Lead not found'
            });
        }

        const activity = await getLeadActivity(leadId);

        res.status(200).json({
            status: 'success',
            data: { activity }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

export default router;
