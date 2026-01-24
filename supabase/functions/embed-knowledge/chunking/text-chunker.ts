/**
 * Text chunking utility
 * Splits text into 512-token chunks with 50-token overlap
 */

const CHUNK_SIZE = 512; // tokens (~2048 characters)
const OVERLAP = 50; // tokens (~200 characters)
const AVG_CHARS_PER_TOKEN = 4; // Rough estimate

interface Chunk {
  content: string;
  index: number;
}

/**
 * Split text into overlapping chunks
 * Respects paragraph boundaries when possible
 */
export function chunkText(text: string): Chunk[] {
  const chunks: Chunk[] = [];
  const chunkSizeChars = CHUNK_SIZE * AVG_CHARS_PER_TOKEN;
  const overlapChars = OVERLAP * AVG_CHARS_PER_TOKEN;

  // Split into paragraphs first
  const paragraphs = text.split(/\n\n+/);
  
  let currentChunk = '';
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    const trimmedParagraph = paragraph.trim();
    
    if (!trimmedParagraph) continue;

    // If adding this paragraph exceeds chunk size
    if (currentChunk.length + trimmedParagraph.length > chunkSizeChars) {
      // Save current chunk if it has content
      if (currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          index: chunkIndex++,
        });

        // Start new chunk with overlap from previous chunk
        const overlapText = currentChunk.slice(-overlapChars);
        currentChunk = overlapText + '\n\n' + trimmedParagraph;
      } else {
        // Paragraph itself is too large, split it
        let remainingText = trimmedParagraph;
        
        while (remainingText.length > chunkSizeChars) {
          const chunkText = remainingText.slice(0, chunkSizeChars);
          chunks.push({
            content: chunkText.trim(),
            index: chunkIndex++,
          });

          // Move forward with overlap
          remainingText = remainingText.slice(chunkSizeChars - overlapChars);
        }

        currentChunk = remainingText;
      }
    } else {
      // Add paragraph to current chunk
      currentChunk += (currentChunk ? '\n\n' : '') + trimmedParagraph;
    }
  }

  // Save final chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      index: chunkIndex,
    });
  }

  console.log(`Created ${chunks.length} chunks from ${text.length} characters`);
  
  return chunks;
}
