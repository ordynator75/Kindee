// ============================================================
// Kindee Server — entry point
// ============================================================

import express from 'express';
import { createServer } from 'http';
import { setupWebSocket } from './ws/ws-handler.js';

const PORT = parseInt(process.env.PORT ?? '3001', 10);

const app = express();
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'kindee-server', timestamp: Date.now() });
});

// Activities list
app.get('/api/activities', (_req, res) => {
  import('./activities/activity-registry.js').then(({ getAllActivities }) => {
    res.json(getAllActivities());
  });
});

const server = createServer(app);
setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`🎮 Kindee server running on http://localhost:${PORT}`);
  console.log(`   WebSocket ready for connections`);
});
