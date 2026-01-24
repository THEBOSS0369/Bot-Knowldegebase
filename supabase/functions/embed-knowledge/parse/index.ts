/**
 * Parser dispatcher - routes to correct parser based on file extension
 */

import { parseDOCX } from './docx.ts';
import { parseText, parseMarkdown } from './text.ts';
import { processMarkdown } from '../../_lib/markdown-parser.ts';

export async function parseFile(
  file: Blob,
  fileName: string
): Promise<{ content: string; sections: Array<{ content: string }> }> {
  const fileExtension = fileName.split('.').pop()?.toLowerCase();
  
  if (fileExtension === 'docx') {
    // Parse DOCX
    const textContent = await parseDOCX(file);
    
    // Chunk DOCX by character length (EXACT same logic as process/index.ts lines 88-103)
    const maxChunkSize = 2500;
    const chunks: string[] = [];
    
    if (textContent.length > maxChunkSize) {
      const numChunks = Math.ceil(textContent.length / maxChunkSize);
      const chunkSize = Math.ceil(textContent.length / numChunks);
      
      for (let i = 0; i < numChunks; i++) {
        chunks.push(textContent.substring(i * chunkSize, (i + 1) * chunkSize));
      }
    } else {
      chunks.push(textContent);
    }
    
    return {
      content: textContent,
      sections: chunks.map(content => ({ content })),
    };
  } else {
    // Parse Markdown/Text (default)
    const textContent = await parseText(file);
    const processed = processMarkdown(textContent);
    
    return {
      content: textContent,
      sections: processed.sections.map(({ content }) => ({ content })),
    };
  }
}
