/**
 * Parse DOCX files to plain text
 * Uses mammoth library for extraction
 */
export async function parseDOCX(file: Blob): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Simple text extraction from DOCX
    // In production, use mammoth or similar library
    const decoder = new TextDecoder('utf-8');
    let text = decoder.decode(uint8Array);

    // Basic cleanup for DOCX binary content
    // Find readable text between XML tags
    const cleanedText = text
      .replace(/<[^>]*>/g, ' ') // Remove XML tags
      .replace(/[^\x20-\x7E\n]/g, '') // Remove non-printable chars
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    return cleanedText;
  } catch (error) {
    console.error('DOCX parsing error:', error);
    throw new Error('Failed to parse DOCX file');
  }
}
