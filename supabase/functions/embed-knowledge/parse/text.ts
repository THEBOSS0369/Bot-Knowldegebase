/**
 * Text/Markdown parser - EXACT same logic as _lib/markdown-parser.ts
 */

import { processMarkdown } from '../../_lib/markdown-parser.ts';

export function parseMarkdown(content: string): Array<{ content: string }> {
  const processed = processMarkdown(content);
  return processed.sections.map(({ content }) => ({ content }));
}

export async function parseText(file: Blob): Promise<string> {
  return await file.text();
}
