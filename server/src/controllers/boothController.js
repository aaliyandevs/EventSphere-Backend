import Booth from '../models/booth.js';
import Expo from '../models/expo.js';
import ExhibitorApplication from '../models/exhibitorApplication.js';

function boothDetails(body = {}) {
    const { products = [], staff = [] } = body;
    if (![products, staff].every((list) => Array.isArray(list) && list.every((value) => typeof value === 'string'))) {
        return null;
    }
    return { products: products.map((value) => value.trim()).filter(Boolean), staff: staff.map((value) => value.trim()).filter(Boolean) };
}

const boothController = {
    async list(req, res, next) {
        try {
            const { id } = req.params;
            const expos = await Expo.find({ deletedAt: null }).select('title location status floorPlan').sort({ startDate: 1 }).lean();
            const expoIds = expos.map(({ _id }) => _id);
            const [booths, approvedExpoIds] = await Promise.all([
                Booth.find({ expo: { $in: expoIds } }).populate('assignedExhibitor', 'companyName name').sort({ boothNumber: 1 }).lean(),
                ExhibitorApplication.distinct('expo', { exhibitor: id, status: 'approved' })
            ]);

            const data = booths.map(({ staff, ...booth }) => {
                if (booth.assignedExhibitor && String(booth.assignedExhibitor._id) === id.toLowerCase()) return { ...booth, staff };
                return booth;
            });
            res.json({ data: { expos, booths: data, approvedExpoIds } });
        } catch (error) {
            next(error);
        }
    },

    async reserve(req, res, next) {
        try {
            const { id, boothId } = req.params;
            const details = boothDetails(req.body);
            if (!details) return res.status(400).json({ message: 'Provide products and staff as lists of names.' });

            const booth = await Booth.findById(boothId).select('expo');
            if (!booth) return res.status(404).json({ message: 'Booth not found.' });

            const expo = await Expo.exists({ _id: booth.expo, deletedAt: null, status: { $in: ['upcoming', 'ongoing'] } });
            if (!expo) return res.status(409).json({ message: 'This expo is closed for reservations.' });

            const approved = await ExhibitorApplication.exists({ expo: booth.expo, exhibitor: id, status: 'approved' });
            if (!approved) return res.status(403).json({ message: 'An approved application is required to reserve a booth.' });

            const reserved = await Booth.findOneAndUpdate(
                { _id: boothId, status: 'available', assignedExhibitor: null },
                { ...details, status: 'reserved', assignedExhibitor: id },
                { returnDocument: 'after', runValidators: true }
            );
            if (!reserved) return res.status(409).json({ message: 'This booth is no longer available.' });

            res.json({ data: reserved });
        } catch (error) {
            next(error);
        }
    },

    async update(req, res, next) {
        try {
            const { id, boothId } = req.params;
            const details = boothDetails(req.body);
            if (!details) return res.status(400).json({ message: 'Provide products and staff as lists of names.' });

            const booth = await Booth.findOneAndUpdate(
                { _id: boothId, assignedExhibitor: id, status: 'reserved' },
                details,
                { returnDocument: 'after', runValidators: true }
            );
            if (!booth) return res.status(404).json({ message: 'Assigned booth not found.' });

            res.json({ data: booth });
        } catch (error) {
            next(error);
        }
    }
};

export default boothController;
