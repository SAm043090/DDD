import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RoomRecord {
  code: string;
  state: unknown;
  version: number;
  updatedAt: number;
  clients: Set<Response>;
}

const rooms = new Map<string, RoomRecord>();

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

// Periodically clean up rooms inactive for > 12 hours
setInterval(() => {
  const cutoff = Date.now() - 12 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.updatedAt < cutoff && room.clients.size === 0) {
      rooms.delete(code);
    }
  }
}, 60 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.post('/api/rooms', (req: Request, res: Response) => {
    const code = generateCode();
    const state = req.body?.state ?? null;
    rooms.set(code, {
      code,
      state,
      version: 1,
      updatedAt: Date.now(),
      clients: new Set(),
    });
    res.json({ code, version: 1 });
  });

  app.get('/api/rooms/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ code: room.code, state: room.state, version: room.version });
  });

  app.put('/api/rooms/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    const nextState = req.body?.state;
    const senderId = String(req.body?.senderId || '');
    if (!nextState) {
      res.status(400).json({ error: 'Missing state' });
      return;
    }
    room.state = nextState;
    room.version += 1;
    room.updatedAt = Date.now();

    const payload = JSON.stringify({
      state: room.state,
      version: room.version,
      senderId,
    });
    for (const client of room.clients) {
      try {
        client.write(`data: ${payload}\n\n`);
      } catch {
        room.clients.delete(client);
      }
    }
    res.json({ ok: true, version: room.version });
  });

  app.get('/api/rooms/:code/events', (req: Request, res: Response) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    room.clients.add(res);
    if (room.state) {
      res.write(`data: ${JSON.stringify({ state: room.state, version: room.version, senderId: 'server' })}\n\n`);
    }

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      room.clients.delete(res);
    });
  });

  const isDev = process.env.DEV_SERVER === '1';
  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Drawing Dead tabletop server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
