import { RetrievedChunk } from './retrieval.ts';

/**
 * Build context string from retrieved chunks
 * Formats chunks for inclusion in LLM system prompt
 */
export function buildContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return 'No relevant documents found in the knowledge base.';
  }

  // Format chunks with separators for clarity
  const formattedChunks = chunks
    .map((chunk, index) => {
      return `--- Document ${index + 1} ---\n${chunk.content}`;
    })
    .join('\n\n');

  console.log(`[CONTEXT] Built context from ${chunks.length} chunks`);

  return formattedChunks;
}

/**
 * Check if we have sufficient context
 */
export function hasContext(chunks: RetrievedChunk[]): boolean {
  return chunks.length > 0;
}
