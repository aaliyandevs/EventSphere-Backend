import mongoose from 'mongoose';

const exhibitorApplicationSchema = new mongoose.Schema({

    expo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Expo',
        required: true
    },

    exhibitor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    documents: [String],
    documentName: String,

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },

    rejectionReason: {
        type: String,
        default: null
    },

    boothPreference: { type: String, trim: true, default: '' },
    products: { type: String, trim: true, default: '' },

}, { timestamps: true });

exhibitorApplicationSchema.index(
    { expo: 1, exhibitor: 1 },
    { unique: true }
);

const ExhibitorApplication = mongoose.model(
    'ExhibitorApplication',
    exhibitorApplicationSchema
);

export default ExhibitorApplication;
