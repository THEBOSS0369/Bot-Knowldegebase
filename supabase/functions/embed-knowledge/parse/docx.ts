/**
 * DOCX parser - EXACT same logic as _lib/docx-parser.ts
 * Just importing and re-exporting to keep modular structure
 */

import { parseDOCX as parseDOCXFromLib } from '../../_lib/docx-parser.ts';

export async function parseDOCX(file: Blob): Promise<string> {
  return await parseDOCXFromLib(file);
}
