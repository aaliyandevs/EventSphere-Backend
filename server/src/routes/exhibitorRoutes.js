import express from 'express';
import exhibitorController from '../controllers/exhibitorController.js';

const exhibitorRoute = express.Router();

exhibitorRoute.get(
    '/exhibitors/:id/profile',
    exhibitorController.getCompanyProfile
);

exhibitorRoute.get(
    '/exhibitors/:id/applications',
    exhibitorController.getApplications
);

exhibitorRoute.post(
    '/exhibitors/:id/applications',
    exhibitorController.createApplication
);

export default exhibitorRoute;