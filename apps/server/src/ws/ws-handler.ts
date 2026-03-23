// ============================================================
// WebSocket Handler — manages connections and routes messages
// ============================================================

import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { ClientMessage, ServerMessage } from '@kindee/shared';
import { v4 as uuid } from 'uuid';
import { Session } from './session.js';

const STATE_SYNC_INTERVAL_MS = 2000;

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server });
  const sessions = new Map<WebSocket, Session>();

  wss.on('connection', (ws: WebSocket) => {
    console.log('[WS] Client connected');

    let syncInterval: ReturnType<typeof setInterval> | null = null;

    const send = (msg: ServerMessage) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
      }
    };

    ws.on('message', (data: Buffer) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        console.error('[WS] Invalid JSON');
        return;
      }

      switch (msg.type) {
        case 'session_start': {
          const sessionId = uuid();
          const session = new Session(
            sessionId,
            msg.childName,
            msg.ageGroup,
            send
          );
          sessions.set(ws, session);

          send({
            type: 'session_ready',
            sessionId,
            avatarConfig: {
              name: 'Kindee',
              appearance: 'friendly-creature',
            },
          });

          // Start state sync
          syncInterval = setInterval(() => {
            if (!session.isEnded()) {
              send(session.getStateSync());
            }
          }, STATE_SYNC_INTERVAL_MS);

          console.log(`[WS] Session ${sessionId} started for ${msg.childName}`);
          break;
        }

        case 'sensor_frame': {
          const session = sessions.get(ws);
          if (session && !session.isEnded()) {
            session.processSensorFrame(msg.frame);
          }
          break;
        }

        case 'session_end': {
          const session = sessions.get(ws);
          if (session) {
            session.end(msg.reason);
            sessions.delete(ws);
          }
          if (syncInterval) clearInterval(syncInterval);
          break;
        }
      }
    });

    ws.on('close', () => {
      const session = sessions.get(ws);
      if (session && !session.isEnded()) {
        session.end('parent_stop');
      }
      sessions.delete(ws);
      if (syncInterval) clearInterval(syncInterval);
      console.log('[WS] Client disconnected');
    });

    ws.on('error', (err) => {
      console.error('[WS] Error:', err.message);
    });
  });
}
