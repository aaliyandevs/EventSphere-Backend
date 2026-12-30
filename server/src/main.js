import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import authRoute from './routes/authRoutes.js';
import expoRoute from './routes/expoRoutes.js';
import exhibitorRoute from './routes/exhibitorRoutes.js';
import cookieParser from 'cookie-parser';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

dotenv.config();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
    res.send('EventSphere Backend is Running!');
});

app.use(authRoute);
app.use(expoRoute);
app.use(exhibitorRoute);

app.use(notFound);
app.use(errorHandler);

export default app;