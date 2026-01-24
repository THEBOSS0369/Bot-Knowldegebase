/**
 * Generate embeddings for user queries
 * Uses same model as ingestion for consistency
 * 
 * NOTE: For production with OpenRouter, replace:
 * - baseURL: 'https://openrouter.ai/api/v1'
 * - apiKey: Deno.env.get('OPENROUTER_API_KEY')
 * - model: 'openai/text-embedding-3-small'
 */

interface EmbeddingResponse {
  data: Array<{
    embedding: number[];
    index: number;
  }>;
}

/**
 * Generate embedding for a single query
 * Must use same model as document embeddings
 */
export async function generateQueryEmbedding(query: string): Promise<number[]> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  // FOR PRODUCTION WITH OPENROUTER:
  // const baseURL = 'https://openrouter.ai/api/v1';
  // const apiKey = Deno.env.get('OPENROUTER_API_KEY');
  // const model = 'openai/text-embedding-3-small';

  const baseURL = 'https://api.openai.com/v1';
  const model = 'text-embedding-3-small';

  try {
    const response = await fetch(`${baseURL}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        input: [query],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Embedding API error: ${error}`);
    }

    const data: EmbeddingResponse = await response.json();
    const embedding = data.data[0].embedding;

    console.log(`[QUERY] Generated embedding (${embedding.length}d) for: "${query}"`);

    return embedding;
  } catch (error) {
    console.error('[QUERY] Embedding generation failed:', error);
    throw error;
  }
}
