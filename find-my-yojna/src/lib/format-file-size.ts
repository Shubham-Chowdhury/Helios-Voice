/**
 * Find My Yojna — File Size Formatting Utility (format-file-size.ts)
 * Converts raw bytes into human-friendly storage units (B, KB, MB, GB).
 */

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/**
 * Formats a byte count into a readable string (e.g. 245760 -> "240 KB", 1048576 -> "1.0 MB").
 *
 * @param bytes File size in bytes
 * @param decimals Decimal precision (default: 1)
 */
export function formatFileSize(
  bytes: number | null | undefined,
  decimals: number = 1
): string {
  if (bytes === null || bytes === undefined || isNaN(bytes) || bytes < 0) {
    return '0 B';
  }

  if (bytes === 0) return '0 B';

  const k = 1024;
  const dm = Math.max(0, decimals);
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unitIndex = Math.min(i, UNITS.length - 1);

  const value = (bytes / Math.pow(k, unitIndex)).toFixed(dm).replace(/\.0$/, '');

  return `${value} ${UNITS[unitIndex]}`;
}
