import jwt from 'jsonwebtoken';

export function authenticateToken(req, res, next) {
    const tokenFromCookie = req.cookies ? req.cookies.accessToken : null;
    const authHeader = req.headers['authorization'];
    const tokenFromHeader = authHeader && authHeader.split(' ')[1];

    const token = tokenFromCookie || tokenFromHeader;

    if (!token) {
        return res.status(401).json({
            status: 'error',
            message: 'Access token is required. Please login.'
        });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid or expired access token.'
            });
        }

        req.user = decodedUser;
        next();
    });
}

// Usage: router.post('/register', authenticateToken, requireRole('admin'), handler)
// Accepts one or more roles: requireRole('admin', 'member')
export function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'You do not have permission to perform this action.'
            });
        }
        next();
    };
}