import mongoose from 'mongoose';
import User from '../models/user.js';

const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const localOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

export async function requireExhibitor(req, res, next) {
    try {
        const id = req.params.id.toLowerCase();
        const origin = req.get('origin');
        const localRequest = loopback.includes(req.socket.remoteAddress)
            && localHost.test(req.get('host') || '')
            && !req.get('x-forwarded-for')
            && (!origin || localOrigin.test(origin));
        const demo = process.env.NODE_ENV !== 'production' && localRequest;
        const user = req.session && req.session.user;

        if (!user && !demo) {
            return res.status(401).json({ message: 'Login required.' });
        }
        if (user && (user.role !== 'exhibitor' || String(user.id).toLowerCase() !== id)) {
            return res.status(403).json({ message: 'Access denied.' });
        }
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid exhibitor ID.' });
        }
        if (!(await User.exists({ _id: id, role: 'exhibitor' }))) {
            return res.status(404).json({ message: 'Exhibitor not found.' });
        }

        next();
    } catch (error) {
        next(error);
    }
}
