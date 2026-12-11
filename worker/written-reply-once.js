import { sha256 } from './mail-http.js';

export const WRITTEN_REVIEW_PREFIX = 'reply_written_';
const hash = /^[0-9a-f]{64}$/;

export function writtenReplyOnce(raw, now) {
  if (typeof raw !== 'string' || raw.length > 640) return null;
  try {
    const { id, recipient, digest, draftHash, expiresAt } = JSON.parse(raw);
    const deadline = Date.parse(expiresAt);
    const current = Date.parse(now);
    if (typeof id !== 'string' || !/^reply_written_[a-z0-9]{8,64}$/.test(id) ||
        typeof recipient !== 'string' || recipient !== recipient.toLowerCase() || !recipient.includes('@') ||
        typeof digest !== 'string' || !hash.test(digest) || typeof draftHash !== 'string' || !hash.test(draftHash) ||
        !Number.isFinite(current) || !Number.isFinite(deadline) || deadline <= current || deadline - current > 30 * 60_000) return null;
    return { id, recipient, digest, draftHash };
  } catch {
    return null;
  }
}

export async function matchesWrittenSend(target, { id, recipient, digest, subject, text }) {
  return target.id === id && target.recipient === recipient && target.digest === digest &&
    await sha256(JSON.stringify([subject, text])) === target.draftHash;
}
