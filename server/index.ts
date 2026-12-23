import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { clientFiles } from './files.ts';
import { LeaderboardStore } from './Leaderboard.ts';
import { RoomManager } from './RoomManager.ts';

const app = express();
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 10_000, pingInterval: 10_000, pingTimeout: 8_000 });
const leaderboard = new LeaderboardStore();
const rooms = new RoomManager(io, { onMatchEnd: (sim) => leaderboard.recordMatch(sim) });

// In production this file is dist/server.js, next to the built client in dist/client.
const client = join(dirname(fileURLToPath(import.meta.url)), 'client');
app.disable('x-powered-by');
app.get('/healthz', (_req, res) => { res.json({ ok: true, ...rooms.stats }); });
app.get('/api/leaderboard', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(leaderboard.snapshot());
});
app.use(...clientFiles(client));

const port = Number(process.env.PORT) || 3000;
http.listen(port, () => console.log(`Scoop Wars server on http://localhost:${port}`));
