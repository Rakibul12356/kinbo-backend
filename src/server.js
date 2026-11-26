import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import { seedAdmin } from './config/seedAdmin.js';
import categoryRoutes from './routes/category.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploaded files (e.g. avatars)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Basic health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server is healthy and running',
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
  res.send('Kinbo Backend API is running');
});

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  // Automatically check/seed default admin
  await seedAdmin();
});


//category and sub category routes

app.use('/api/v1/categories', categoryRoutes);