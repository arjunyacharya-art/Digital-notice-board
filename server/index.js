// Local / self-hosted server: the API plus, after `npm run build`, the React app.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import app from './app.js';
import { DIST_DIR, PORT } from './config.js';

const server = express();
server.use(app);

if (existsSync(DIST_DIR)) {
  server.use(express.static(DIST_DIR));
  server.get(/^(?!\/(api|uploads)\/).*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

server.listen(PORT, () => {
  console.log(`Notice board API running on http://localhost:${PORT}`);
});
