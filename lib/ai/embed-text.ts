/**
 * Texts that announcements and events are embedded from. Plain module (no server-only), so
 * the seed runner and the seed-embeddings script build exactly the same strings as the app.
 */

/** The text an announcement is embedded from; use the same builder everywhere. */
export function announcementEmbeddingText(a: {
  title: string;
  description: string;
  categoryName?: string;
}) {
  return [a.categoryName, a.title, a.description].filter(Boolean).join(". ");
}

/** The text an event is embedded from. */
export function eventEmbeddingText(e: { title: string; description: string; category: string }) {
  return [e.category, e.title, e.description].filter(Boolean).join(". ");
}
