/**
 * DOCX Parser
 * Extracts text from Microsoft Word documents using mammoth library
 */

import mammoth from 'mammoth';

/**
 * Parse DOCX file
 * @param file - DOCX File/Blob object
 * @returns Extracted text content
 */
export async function parseDOCX(file: Blob): Promise<string> {
  console.log(`[Parser:DOCX] Parsing file (${file.size} bytes)`);

  try {
    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // Use mammoth to extract text
    const result = await mammoth.extractRawText({ arrayBuffer });

    console.log(`[Parser:DOCX] Extracted ${result.value.length} characters`);

    if (result.messages.length > 0) {
      console.warn('[Parser:DOCX] Warnings:', result.messages);
    }

    if (!result.value || result.value.trim().length === 0) {
      throw new Error('No text content found in DOCX file');
    }

    return result.value;
  } catch (error) {
    console.error('[Parser:DOCX] Error parsing DOCX:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to parse DOCX file: ${errorMessage}`);
  }
}
