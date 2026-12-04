import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import {
  getHealthPayload,
  analyzeScriptPayload,
  generateVoicePersonaPayload,
  generateTtsPayload,
} from './server/geminiService';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));

// GET /api/health
app.get('/api/health', (_req, res) => {
  const result = getHealthPayload();
  return res.status(result.status).json(result.body);
});

// POST /api/analyze-script
app.post('/api/analyze-script', async (req, res) => {
  try {
    const result = await analyzeScriptPayload(req.body);
    return res.status(result.status).json(result.body);
  } catch (error: any) {
    console.error('Error analyzing script:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to analyze script with AI.',
    });
  }
});

// POST /api/generate-voice-persona
app.post('/api/generate-voice-persona', async (req, res) => {
  try {
    const result = await generateVoicePersonaPayload(req.body);
    return res.status(result.status).json(result.body);
  } catch (error: any) {
    console.error('Error generating voice persona:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate voice persona.',
    });
  }
});

// POST /api/tts/generate
app.post('/api/tts/generate', async (req, res) => {
  try {
    const result = await generateTtsPayload(req.body);
    return res.status(result.status).json(result.body);
  } catch (error: any) {
    console.error('Error generating audio:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to synthesize speech.',
    });
  }
});


// Pure-Node ZIP archive builder (no external packages needed)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function collectProjectFiles(rootDir: string, currentDir = rootDir): { relPath: string; fullPath: string }[] {
  const ignoredDirs = new Set(['node_modules', 'dist', '.git', '.aistudio', 'build', 'coverage']);
  const ignoredFiles = new Set(['.env', '.env.local', '.DS_Store', 'bun.lock', 'package-lock.json']);
  const results: { relPath: string; fullPath: string }[] = [];

  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (ignoredDirs.has(entry.name)) continue;
      results.push(...collectProjectFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      if (relPath.startsWith('public/assets/aistudio/') && entry.name !== 'Vox_icon_2c8e86b3.png') continue;
      if (ignoredFiles.has(entry.name) || (entry.name.startsWith('.env.') && entry.name !== '.env.example')) continue;
      if (entry.name.endsWith('.zip')) continue;
      results.push({ relPath, fullPath });
    }
  }
  return results;
}

function createZipBuffer(files: { relPath: string; fullPath: string }[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath);
    const compressed = zlib.deflateRawSync(raw);
    const useDeflate = compressed.length < raw.length;
    const payload = useDeflate ? compressed : raw;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(raw);
    const nameBuf = Buffer.from(`voxscript-studio/${file.relPath}`, 'utf8');

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, payload);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralChunks);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDir.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDir, endRecord]);
}

// GET /api/download-project
// Downloads the full project source code as a .zip archive
app.get('/api/download-project', (_req, res) => {
  try {
    const projectRoot = process.cwd();
    const files = collectProjectFiles(projectRoot);
    const zipBuffer = createZipBuffer(files);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="voxscript-studio-project.zip"');
    res.setHeader('Content-Length', zipBuffer.length);
    return res.send(zipBuffer);
  } catch (error: any) {
    console.error('Error building project ZIP:', error);
    return res.status(500).json({ error: error?.message || 'Failed to package project ZIP.' });
  }
});

// Start Express server and mount Vite in development
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile('dist/index.html', { root: '.' });
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoxScript server active on http://localhost:${PORT}`);
  });
}

startServer();
