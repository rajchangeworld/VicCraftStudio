import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { PUBLIC_DIR } from './utils/storage.js';
import { notFound, errorHandler } from './middleware/index.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import inquiryRoutes from './routes/inquiries.js';
import quotationRoutes from './routes/quotations.js';
import videoRoutes from './routes/videos.js';
import { categories, services } from './routes/catalog.js';
import { contact, settings, uploads, stats } from './routes/misc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // YouTube embeds refuse to play when the page sends no referrer (helmet's default)
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: false, // CSP is set by the frontend host; images come from Cloudinary/Unsplash
  })
);
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize());
if (!env.isProd) app.use(morgan('dev'));

// Public uploaded images (local storage mode). Private client files are never served statically.
// Videos are served with range support by express.static, so browsers can seek and stream.
app.use('/uploads', express.static(PUBLIC_DIR, { maxAge: '30d', immutable: true, acceptRanges: true }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/categories', categories);
app.use('/api/services', services);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/contact', contact);
app.use('/api/settings', settings);
app.use('/api/uploads', uploads);
app.use('/api/stats', stats);
app.use('/api', notFound);

// In production, serve the built React app from the same server
const clientDist = path.resolve(__dirname, '../../client/dist');
if (env.isProd && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '7d', index: false }));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(errorHandler);

connectDB()
  .then(() => app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`)))
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
