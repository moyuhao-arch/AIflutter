// Session-based message persistence across requests

import type { MessageParam } from "@anthropic-ai/sdk/resources/index.mjs";

interface Session {
  id: string;
  messages: MessageParam[];
  projectId?: string;
  createdAt: number;
  lastAccess: number;
}

const sessions = new Map<string, Session>();
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

// Clean expired sessions every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.lastAccess > SESSION_TTL) sessions.delete(id);
  }
}, 300_000);

export function getOrCreateSession(sessionId: string): Session {
  const existing = sessions.get(sessionId);
  if (existing) {
    existing.lastAccess = Date.now();
    return existing;
  }
  const session: Session = {
    id: sessionId,
    messages: [],
    createdAt: Date.now(),
    lastAccess: Date.now(),
  };
  sessions.set(sessionId, session);
  return session;
}

export function getSessionMessages(sessionId: string): MessageParam[] {
  return getOrCreateSession(sessionId).messages;
}

export function setSessionMessages(
  sessionId: string,
  messages: MessageParam[],
): void {
  const s = getOrCreateSession(sessionId);
  s.messages = messages;
}

export function clearSession(sessionId: string): void {
  sessions.delete(sessionId);
}
