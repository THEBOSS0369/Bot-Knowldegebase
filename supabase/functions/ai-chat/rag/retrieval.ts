import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../../_lib/database.ts';

export interface RetrievedChunk {
  content: string;
  similarity: number;
}

/**
 * Semantic search using vector similarity
 * Calls match_document_sections RPC
 * Returns top N relevant chunks
 */
export async function retrieveRelevantChunks(
  supabase: SupabaseClient<Database>,
  queryEmbedding: number[],
  options: {
    threshold?: number;
    limit?: number;
  } = {}
): Promise<RetrievedChunk[]> {
  const { threshold = 0.18, limit = 10 } = options;

  console.log(`[RETRIEVAL] Searching with threshold=${threshold}, limit=${limit}`);

  const { data: chunks, error } = await supabase.rpc('match_document_sections', {
    embedding: JSON.stringify(queryEmbedding),
    match_threshold: threshold,
  })
    .select('content')
    .limit(limit);

  if (error) {
    console.error('[RETRIEVAL] Search failed:', error);
    throw new Error('Failed to retrieve relevant chunks');
  }

  // In production, the RPC should return similarity scores
  // For now, we'll just map to the format we need
  const retrievedChunks: RetrievedChunk[] = (chunks || []).map((chunk) => ({
    content: chunk.content,
    similarity: 1.0, // Placeholder - ideally returned from RPC
  }));

  console.log(`[RETRIEVAL] Found ${retrievedChunks.length} matching chunks`);

  return retrievedChunks;
}
