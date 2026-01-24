/**
 * Generate embeddings using Supabase gte-small (EXACT same as embed/index.ts)
 * This is just the embedding logic extracted into a reusable module
 */

const model = new Supabase.ai.Session('gte-small');

/**
 * Generate embeddings for document sections
 * Uses gte-small model (384 dimensions)
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const embeddings: number[][] = [];
  
  for (const text of texts) {
    const output = (await model.run(text, {
      mean_pool: true,
      normalize: true,
    })) as number[];
    
    embeddings.push(output);
  }
  
  return embeddings;
}
