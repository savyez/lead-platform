import express from 'express';
import { createUser } from '../db.js';

const router = express.Router();

router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Name, email and password are required'
            });
        }
        const user = await createUser(name, email, password);
        res.status(201).json({
            status: 'success',
            data: {
                user
            }
        });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                status: 'error',
                message: 'User with this email already exists'
            });
        }
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

export default router;