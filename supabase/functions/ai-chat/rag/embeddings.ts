/**
 * Generate query embeddings using gte-small
 * EXACT same model as ingestion (384d)
 */

const model = new Supabase.ai.Session('gte-small');

export async function generateQueryEmbedding(query: string): Promise<number[]> {
  const output = (await model.run(query, {
    mean_pool: true,
    normalize: true,
  })) as number[];
  
  return output;
}
