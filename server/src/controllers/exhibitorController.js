import User from '../models/user.js';

const exhibitorController = {
    async getCompanyProfile(req, res, next) {
        try {
            const profile = await User.findOne({
                _id: req.params.id,
                role: 'exhibitor'
            }).select('companyName category contactEmail businessPhone description products logo -_id');

            if (!profile) {
                return res.status(404).json({ message: 'Exhibitor not found.' });
            }

            res.json({ data: profile });
        } catch (error) {
            next(error);
        }
    }
};

export default exhibitorController;