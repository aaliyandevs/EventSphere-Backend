import { rm } from 'node:fs/promises';
import { basename } from 'node:path';
import User from '../models/user.js';
import Expo from '../models/expo.js';
import ExhibitorApplication from '../models/exhibitorApplication.js';
import Booth from '../models/booth.js';
import { documentDirectory } from '../middleware/uploadSupportingDocument.js';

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
            const exhibitor = req.params.id;
            const [applications, booths] = await Promise.all([
                ExhibitorApplication.find({ exhibitor })
                    .populate('expo', 'title startDate endDate location')
                    .sort({ createdAt: -1 }).lean(),
                Booth.find({ assignedExhibitor: exhibitor }).select('expo boothNumber').lean()
            ]);

            res.status(200).json({
                data: applications.map((application) => ({
                    ...application,
                    assignedBooths: application.expo
                        ? booths.filter(({ expo }) => String(expo) === String(application.expo._id)).map(({ boothNumber }) => boothNumber)
                        : []
                }))
            });

        } catch (error) {
            next(error);
        }
    },

    downloadDocument: async (req, res, next) => {
        try {
            const { id, applicationId, file } = req.params;
            if (!/^[a-f0-9]{32}$/.test(file)) {
                return res.status(404).json({ message: 'Document not found.' });
            }

            const application = await ExhibitorApplication.findOne({
                _id: applicationId, exhibitor: id, documents: file
            }).select('documentName');
            if (!application) return res.status(404).json({ message: 'Document not found.' });

            res.download(file, application.documentName || 'supporting-document', { root: documentDirectory }, (error) => {
                if (!error) return;
                if (error.code === 'ENOENT' && !res.headersSent) {
                    return res.status(404).json({ message: 'Document not found.' });
                }
                next(error);
            });
        } catch (error) {
            next(error);
        }
    },

    // Submit new application
    createApplication: async (req, res, next) => {
        const { file } = req;
        let applicationSaved = false;

        try {
            const { expo, boothPreference, products } = req.body || {};
            const exhibitorId = req.params.id;

            if (typeof expo !== 'string' || !expo.trim()) {
                return res.status(400).json({
                    message: 'Please select an expo.'
                });
            }

            if (!file || !file.size) {
                return res.status(400).json({
                    message: 'Please upload a supporting document.'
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
                products,
                documents: [file.filename],
                documentName: basename(file.originalname)
            });

            applicationSaved = true;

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
        } finally {
            if (file && !applicationSaved) {
                try {
                    await rm(file.path, { force: true });
                } catch (cleanupError) {
                    console.error('Could not remove rejected upload:', cleanupError);
                }
            }
        }
    }

};

export default exhibitorController;
