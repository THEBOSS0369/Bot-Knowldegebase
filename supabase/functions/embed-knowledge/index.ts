import { createClient } from '@supabase/supabase-js';
import { Database } from '../_lib/database.ts';
import { parseFile } from './parse/index.ts';
import { chunkText } from './chunking/text-chunker.ts';
import { generateEmbeddings } from './embeddings/openai.ts';

/**
 * Main ingestion handler
 * Orchestrates: parse → chunk → embed → store
 * 
 * Flow:
 * 1. Download uploaded file from storage
 * 2. Parse file to extract text (dispatches to correct parser)
 * 3. Chunk text into 512-token pieces with 50-token overlap
 * 4. Generate embeddings for all chunks (batched)
 * 5. Store chunks with embeddings in database
 */

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');

Deno.serve(async (req) => {
  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response(
      JSON.stringify({
        error: 'Missing environment variables.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const authorization = req.headers.get('Authorization');

  if (!authorization) {
    return new Response(
      JSON.stringify({ error: `No authorization header passed` }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        authorization,
      },
    },
    auth: {
      persistSession: false,
    },
  });

  try {
    const { document_id } = await req.json();

    console.log(`[INGESTION] Starting for document_id: ${document_id}`);

    // Step 1: Fetch document metadata
    const { data: document } = await supabase
      .from('documents_with_storage_path')
      .select()
      .eq('id', document_id)
      .single();

    if (!document?.storage_object_path) {
      return new Response(
        JSON.stringify({ error: 'Failed to find uploaded document' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Step 2: Download file from storage
    const { data: file } = await supabase.storage
      .from('files')
      .download(document.storage_object_path);

    if (!file) {
      return new Response(
        JSON.stringify({ error: 'Failed to download storage object' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Step 3: Parse file → text
    const fileName = document.name || 'unknown';
    const textContent = await parseFile(file, fileName);
    console.log(`[INGESTION] Extracted ${textContent.length} characters`);

    // Step 4: Chunk text
    const chunks = chunkText(textContent);
    console.log(`[INGESTION] Created ${chunks.length} chunks`);

    // Step 5: Generate embeddings (batched)
    const chunkTexts = chunks.map((chunk) => chunk.content);
    const embeddings = await generateEmbeddings(chunkTexts);
    console.log(`[INGESTION] Generated ${embeddings.length} embeddings`);

    // Step 6: Store chunks with embeddings
    const sectionsToInsert = chunks.map((chunk, index) => ({
      document_id,
      content: chunk.content,
      embedding: JSON.stringify(embeddings[index]), // pgvector expects JSON string
    }));

    const { error } = await supabase
      .from('document_sections')
      .insert(sectionsToInsert);

    if (error) {
      console.error('[INGESTION] Failed to save sections:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to save document sections' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`[INGESTION] ✓ Saved ${chunks.length} sections for '${fileName}'`);

    return new Response(
      JSON.stringify({
        success: true,
        chunks: chunks.length,
        fileName,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('[INGESTION] Error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});
