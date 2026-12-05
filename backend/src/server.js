import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { CHAT_UPLOAD_DIR } from './controllers/liveChat.controller.js';
import { initChatSocket } from './socket/chatSocket.js';

const app = express();
const server = http.createServer(app);

// Trust proxy when deployed behind Vercel / reverse proxy
app.set('trust proxy', 1);

const allowedOrigins = Array.from(
  new Set([
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
  ])
);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || /\.vercel\.app$/i.test(origin)) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
};

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Serve validated chat attachments cleanly
app.use('/uploads/chat', express.static(CHAT_UPLOAD_DIR));

app.get('/', (_req, res) =>
  res.json({
    success: true,
    message: 'MediCare Patient Management Backend API is running',
    environment: process.env.VERCEL ? 'vercel-serverless' : process.env.NODE_ENV || 'development',
  })
);
app.get('/health', (_req, res) =>
  res.json({
    success: true,
    message: 'Patient Management API is running',
    environment: process.env.VERCEL ? 'vercel-serverless' : process.env.NODE_ENV || 'development',
  })
);
app.use('/api', routes);
app.use('/', routes);
app.use(notFound);
app.use(errorHandler);

if (!process.env.VERCEL) {
  initChatSocket(server, allowedOrigins);
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`API & Socket.IO listening on ${port}`));
}

export { app, server };
export default app;
