import express from 'express';
import exhibitorController from '../controllers/exhibitorController.js';

const exhibitorRoute = express.Router();

exhibitorRoute.get('/exhibitors/:id/profile', exhibitorController.getCompanyProfile);
export default exhibitorRoute;