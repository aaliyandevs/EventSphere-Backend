import User from '../models/user.js';
import Expo from '../models/expo.js';
import ExhibitorApplication from '../models/exhibitorApplication.js';

const exhibitorController = {

    // Get company profile
    getCompanyProfile: async (req, res, next) => {
        try {
            const profile = await User.findOne({
                _id: req.params.id,
                role: 'exhibitor'
            }).select('companyName category contactEmail businessPhone description products logo -_id');

            if (!profile) {
                return res.status(404).json({
                    message: 'Exhibitor not found.'
                });
            }

            res.status(200).json({ data: profile });

        } catch (error) {
            next(error);
        }
    },

    // Get exhibitor applications
    getApplications: async (req, res, next) => {
        try {
            const exhibitor = await User.exists({
                _id: req.params.id,
                role: 'exhibitor'
            });

            if (!exhibitor) {
                return res.status(404).json({
                    message: 'Exhibitor not found.'
                });
            }

            const applications = await ExhibitorApplication.find({
                exhibitor: req.params.id
            })
                .populate('expo', 'title startDate endDate location')
                .sort({ createdAt: -1 });

            res.status(200).json({
                data: applications
            });

        } catch (error) {
            next(error);
        }
    },

    // Submit new application
    createApplication: async (req, res, next) => {
        try {
            const { expo, boothPreference, products } = req.body;
            const exhibitorId = req.params.id;

            if (!expo) {
                return res.status(400).json({
                    message: 'Please select an expo.'
                });
            }

            const exhibitor = await User.exists({
                _id: exhibitorId,
                role: 'exhibitor'
            });

            if (!exhibitor) {
                return res.status(404).json({
                    message: 'Exhibitor not found.'
                });
            }

            const selectedExpo = await Expo.findOne({
                _id: expo,
                status: 'upcoming',
                deletedAt: null
            });

            if (!selectedExpo) {
                return res.status(404).json({
                    message: 'Upcoming expo not found.'
                });
            }

            const existingApplication = await ExhibitorApplication.findOne({
                expo,
                exhibitor: exhibitorId
            });

            if (existingApplication) {
                return res.status(409).json({
                    message: 'You have already applied for this expo.'
                });
            }

            const application = await ExhibitorApplication.create({
                expo,
                exhibitor: exhibitorId,
                boothPreference,
                products
            });

            await application.populate(
                'expo',
                'title startDate endDate location'
            );

            res.status(201).json({
                message: 'Application submitted successfully.',
                data: application
            });

        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'You have already applied for this expo.'
                });
            }

            next(error);
        }
    }

};

export default exhibitorController;