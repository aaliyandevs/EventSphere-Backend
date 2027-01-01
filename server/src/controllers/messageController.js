import mongoose from 'mongoose';
import Booth from '../models/booth.js';
import Message from '../models/message.js';
import User from '../models/user.js';

function conversationFilter(id, contact) {
    return { $or: [{ sender: id, receiver: contact }, { sender: contact, receiver: id }] };
}

async function contactExhibitors(id) {
    const expos = await Booth.distinct('expo', { assignedExhibitor: id });
    return Booth.distinct('assignedExhibitor', { expo: { $in: expos }, assignedExhibitor: { $ne: null } });
}

const messageController = {
    async list(req, res, next) {
        try {
            const { id } = req.params;
            const [messages, exhibitors] = await Promise.all([
                Message.find({ $or: [{ sender: id }, { receiver: id }] }).sort({ createdAt: 1, _id: 1 }).lean(),
                contactExhibitors(id)
            ]);
            const previousContacts = messages.map(({ sender, receiver }) => String(sender) === id.toLowerCase() ? receiver : sender);
            const contacts = await User.find({
                _id: { $ne: id },
                $or: [{ role: 'admin' }, { _id: { $in: [...exhibitors, ...previousContacts] } }]
            }).select('name companyName role').sort({ name: 1 }).lean();

            res.json({ data: { contacts, messages } });
        } catch (error) {
            next(error);
        }
    },

    async send(req, res, next) {
        try {
            const { id } = req.params;
            const { receiver, content } = req.body || {};
            if (typeof receiver !== 'string' || !mongoose.isValidObjectId(receiver) || receiver.toLowerCase() === id.toLowerCase()) {
                return res.status(400).json({ message: 'Select a contact.' });
            }
            if (typeof content !== 'string' || !content.trim() || content.trim().length > 2000) {
                return res.status(400).json({ message: 'Enter a message of up to 2,000 characters.' });
            }

            const contact = await User.findById(receiver).select('role');
            if (!contact) return res.status(404).json({ message: 'Contact not found.' });
            if (contact.role !== 'admin') {
                const exhibitors = await contactExhibitors(id);
                const sharedExpo = exhibitors.some((exhibitor) => String(exhibitor) === String(contact._id));
                if (!sharedExpo && !(await Message.exists(conversationFilter(id, receiver)))) {
                    return res.status(403).json({ message: 'This contact is unavailable.' });
                }
            }

            const message = await Message.create({ sender: id, receiver, content: content.trim() });
            res.status(201).json({ data: message });
        } catch (error) {
            next(error);
        }
    },

    async markRead(req, res, next) {
        try {
            const { id, contactId } = req.params;
            await Message.updateMany({ sender: contactId, receiver: id, readAt: null }, { readAt: new Date() });
            res.status(204).end();
        } catch (error) {
            next(error);
        }
    }
};

export default messageController;
