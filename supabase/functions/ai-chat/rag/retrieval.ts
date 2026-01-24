import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../../_lib/database.ts';

export async function retrieveRelevantChunks(
  supabase: SupabaseClient<Database>,
  queryEmbedding: number[],
  options: { threshold?: number; limit?: number } = {}
): Promise<Array<{ content: string }>> {
  const { threshold = 0.18, limit = 10 } = options;

  const { data: documents, error } = await supabase
    .rpc('match_document_sections', {
      embedding: JSON.stringify(queryEmbedding),
      match_threshold: threshold,
    })
    .select('content')
    .limit(limit);

  if (error) {
    console.error('[RETRIEVAL] Error:', error);
    return [];
  }

  return documents || [];
}
