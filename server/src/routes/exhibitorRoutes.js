import express from 'express';
import exhibitorController from '../controllers/exhibitorController.js';
import boothController from '../controllers/boothController.js';
import messageController from '../controllers/messageController.js';
import { requireExhibitor } from '../middleware/exhibitorAccess.js';
import uploadSupportingDocument from '../middleware/uploadSupportingDocument.js';

const exhibitorRoute = express.Router();

exhibitorRoute.use('/exhibitors/:id', requireExhibitor);
exhibitorRoute.get('/exhibitors/:id/profile', exhibitorController.getCompanyProfile);
exhibitorRoute.get('/exhibitors/:id/applications', exhibitorController.getApplications);
exhibitorRoute.get('/exhibitors/:id/applications/:applicationId/documents/:file', exhibitorController.downloadDocument);
exhibitorRoute.post('/exhibitors/:id/applications', uploadSupportingDocument, exhibitorController.createApplication);
exhibitorRoute.get('/exhibitors/:id/booths', boothController.list);
exhibitorRoute.post('/exhibitors/:id/booths/:boothId/reserve', boothController.reserve);
exhibitorRoute.patch('/exhibitors/:id/booths/:boothId', boothController.update);
exhibitorRoute.get('/exhibitors/:id/messages', messageController.list);
exhibitorRoute.post('/exhibitors/:id/messages', messageController.send);
exhibitorRoute.patch('/exhibitors/:id/messages/:contactId/read', messageController.markRead);

export default exhibitorRoute;
