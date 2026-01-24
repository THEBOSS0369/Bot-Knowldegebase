import { Database } from '../../_lib/database.ts';

/**
 * Parse text files
 * Simple text extraction
 */
export async function parseText(file: Blob): Promise<string> {
  const textContent = await file.text();
  return textContent.trim();
}
