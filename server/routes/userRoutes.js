import express from 'express';
import { getAllUsers, findUserById, updateUserRole } from '../db.js';
import { isAuthenticated, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/users — admin-only, fetch all users
router.get('/', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const users = await getAllUsers();
        res.status(200).json({
            status: 'success',
            data: { users }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// PATCH /api/users/:id/role — admin-only, assign/update user role
router.patch('/:id/role', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id, 10);
        const { role } = req.body;

        if (isNaN(userId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid user ID'
            });
        }

        if (!role || !['admin', 'member'].includes(role)) {
            return res.status(400).json({
                status: 'error',
                message: "Role is required and must be either 'admin' or 'member'"
            });
        }

        const existingUser = await findUserById(userId);
        if (!existingUser) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        const updatedUser = await updateUserRole(userId, role);
        const adminUser = await findUserById(req.user.id);

        res.status(200).json({
            status: 'success',
            message: `User role successfully updated to ${role}`,
            data: { 
                user: updatedUser,
                updated_by: adminUser ? {
                    id: adminUser.id,
                    name: adminUser.name,
                    email: adminUser.email,
                    role: adminUser.role
                } : {
                    id: req.user.id,
                    email: req.user.email,
                    role: req.user.role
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

export default router;
