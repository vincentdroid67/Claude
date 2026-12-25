// When the start page asks for a backup (spec.md "Backup"). Pure function.
// The learning data lives only on this device. If the browser does not protect it ("persisted"),
// iOS may delete it when storage runs low, so the app warns earlier and more clearly.

const DAY = 24 * 3600 * 1000;
export const BACKUP_REMINDER_DAYS = 14;
export const UNPROTECTED_REMINDER_DAYS = 7;

/**
 * "unprotected": not protected and no backup for 7 days → red warning.
 * "reminder": no backup for 14 days → normal reminder. null: nothing to say.
 * persisted null = unknown (still checking, or the browser cannot tell): only the normal reminder.
 */
export function backupAdvice(wordCount: number, persisted: boolean | null, lastBackup: number | null, now: number): "unprotected" | "reminder" | null {
  if (wordCount === 0) return null;
  const age = lastBackup === null ? Infinity : now - lastBackup;
  if (persisted === false && age > UNPROTECTED_REMINDER_DAYS * DAY) return "unprotected";
  if (age > BACKUP_REMINDER_DAYS * DAY) return "reminder";
  return null;
}
