/**
 * Main ingestion handler
 * This is EXACT same logic as process/index.ts + embed/index.ts combined into modular structure
 * NO logic changes - just reorganized
 */

import { createClient } from '@supabase/supabase-js';
import { Database } from '../_lib/database.ts';
import { parseFile } from './parse/index.ts';
import { generateEmbeddings } from './embeddings/gte-small.ts';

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

  const { document_id } = await req.json();

  // Step 1: Fetch document metadata (EXACT same as process/index.ts lines 47-61)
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

  // Step 2: Download file (EXACT same as process/index.ts lines 63-75)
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

  // Step 3: Parse file and get sections (uses logic from process/index.ts lines 77-110)
  const fileName = document.name || 'unknown';
  const { sections } = await parseFile(file, fileName);

  // Step 4: Insert sections WITHOUT embeddings first (EXACT same as process/index.ts lines 112-128)
  const { data: insertedSections, error: insertError } = await supabase
    .from('document_sections')
    .insert(
      sections.map(({ content }) => ({
        document_id,
        content,
      }))
    )
    .select('id');

  if (insertError) {
    console.error(insertError);
    return new Response(
      JSON.stringify({ error: 'Failed to save document sections' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  console.log(`Saved ${sections.length} sections for file '${fileName}'`);

  //  Step 5: Generate and update embeddings (EXACT same logic as embed/index.ts lines 63-99)
  const sectionIds = insertedSections.map((s) => s.id);
  const sectionTexts = sections.map((s) => s.content);
  
  const embeddings = await generateEmbeddings(sectionTexts);
  
  // Update each section with its embedding
  for (let i = 0; i < sectionIds.length; i++) {
    const id = sectionIds[i];
    const embedding = JSON.stringify(embeddings[i]);
    
    const { error } = await supabase
      .from('document_sections')
      .update({ embedding })
      .eq('id', id);
    
    if (error) {
      console.error(`Failed to save embedding for section ${id}`);
    }
    
    console.log(`Generated embedding for section ${id}`);
  }

  return new Response(null, {
    status: 204,
    headers: { 'Content-Type': 'application/json' },
  });
});
