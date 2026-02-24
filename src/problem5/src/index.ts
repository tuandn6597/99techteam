import 'reflect-metadata';
import 'dotenv/config';
import express from 'express';
import { connectDB } from './config/database';
import resourceRoutes from './routes/resource.routes';
import { errorHandler } from './middlewares/error.middleware';

const app = express();

app.use(express.json());
app.use('/resources', resourceRoutes);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
