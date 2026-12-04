import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const IS_VERCEL = Boolean(process.env.VERCEL);
export const REPO_DATA_DIR = path.resolve(__dirname, '../../data');
export const WRITABLE_DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), 'pms-data') : REPO_DATA_DIR;
export const CHAT_UPLOAD_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'pms-uploads', 'chat')
  : path.resolve(__dirname, '../../uploads/chat');

export function ensureWritableDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Resolves a writable JSON storage path.
 * On Vercel Serverless (read-only deployment bundle), copies seeded data
 * from backend/data/<filename> into /tmp/pms-data/<filename> on first access.
 */
export function resolveDataFile(filename) {
  ensureWritableDir(WRITABLE_DATA_DIR);
  const target = path.join(WRITABLE_DATA_DIR, filename);

  if (IS_VERCEL && !fs.existsSync(target)) {
    const seedPath = path.join(REPO_DATA_DIR, filename);
    if (fs.existsSync(seedPath)) {
      try {
        fs.copyFileSync(seedPath, target);
      } catch (err) {
        console.warn(`Seed copy warning for ${filename}:`, err.message);
      }
    }
  }

  return target;
}
