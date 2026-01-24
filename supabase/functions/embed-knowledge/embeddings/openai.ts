/**
 * Generate embeddings using OpenAI
 * Model: text-embedding-3-small (1536 dimensions)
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
 * Generate embeddings for multiple text chunks
 * Batches efficiently for performance
 */
export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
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
        input: texts,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Embedding API error: ${error}`);
    }

    const data: EmbeddingResponse = await response.json();

    // Sort by index to preserve order
    const embeddings = data.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);

    console.log(`Generated ${embeddings.length} embeddings (${embeddings[0]?.length}d)`);

    return embeddings;
  } catch (error) {
    console.error('Embedding generation failed:', error);
    throw error;
  }
}

/**
 * Generate single embedding for query
 */
export async function generateQueryEmbedding(text: string): Promise<number[]> {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
}
