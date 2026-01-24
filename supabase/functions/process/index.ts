import { createClient } from '@supabase/supabase-js';
import { Database } from '../_lib/database.ts';
import { processMarkdown } from '../_lib/markdown-parser.ts';
import { parseDOCX } from '../_lib/docx-parser.ts';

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

  // Detect file type based on extension
  const fileName = document.name || 'unknown';
  const fileExtension = fileName.split('.').pop()?.toLowerCase();
  let textContent: string;
  let sections: Array<{ content: string }>;

  if (fileExtension === 'docx') {
    // Process DOCX file
    console.log(`Processing DOCX file: ${fileName}`);
    textContent = await parseDOCX(file);

    // Chunk DOCX text by character length (no markdown headings)
    const maxChunkSize = 2500;
    const chunks: string[] = [];
    
    if (textContent.length > maxChunkSize) {
      const numChunks = Math.ceil(textContent.length / maxChunkSize);
      const chunkSize = Math.ceil(textContent.length / numChunks);
      
      for (let i = 0; i < numChunks; i++) {
        chunks.push(textContent.substring(i * chunkSize, (i + 1) * chunkSize));
      }
    } else {
      chunks.push(textContent);
    }

    sections = chunks.map(content => ({ content }));
  } else {
    // Process Markdown file (default)
    console.log(`Processing Markdown file: ${fileName}`);
    textContent = await file.text();
    const processedMd = processMarkdown(textContent);
    sections = processedMd.sections.map(({ content }) => ({ content }));
  }

  const { error } = await supabase.from('document_sections').insert(
    sections.map(({ content }) => ({
      document_id,
      content,
    }))
  );

  if (error) {
    console.error(error);
    return new Response(
      JSON.stringify({ error: 'Failed to save document sections' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  console.log(
    `Saved ${sections.length} sections for file '${fileName}'`
  );

  return new Response(null, {
    status: 204,
    headers: { 'Content-Type': 'application/json' },
  });
});
