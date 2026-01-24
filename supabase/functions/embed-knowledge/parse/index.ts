import { parseText } from './text.ts';
import { parseDOCX } from './docx.ts';

/**
 * Parser dispatcher
 * Routes file type to correct parser
 */
export async function parseFile(
  file: Blob,
  fileName: string
): Promise<string> {
  const fileExtension = fileName.split('.').pop()?.toLowerCase();

  console.log(`Parsing file: ${fileName} (${fileExtension})`);

  switch (fileExtension) {
    case 'txt':
    case 'md':
    case 'markdown':
      return await parseText(file);

    case 'docx':
    case 'doc':
      return await parseDOCX(file);

    default:
      // Default to text parsing
      console.log(`Unknown file type, attempting text extraction`);
      return await parseText(file);
  }
}
