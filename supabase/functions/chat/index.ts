import { createClient } from '@supabase/supabase-js';
import { OpenAIStream, StreamingTextResponse } from 'ai';
import { codeBlock, oneLine } from 'common-tags';
import OpenAI from 'openai';
import { Database } from '../_lib/database.ts';

const openai = new OpenAI({
  apiKey: Deno.env.get('OPENAI_API_KEY'),
});

// These are automatically injected
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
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

  const { messages, embedding } = await req.json();

  // Get the latest user message for query preprocessing
  const lastUserMessage = messages[messages.length - 1];
  const userQuery = lastUserMessage?.content || '';

  // Step 1: Preprocess query with LLM to fix typos and understand intent
  let cleanedQuery = userQuery;
  try {
    const queryRewriteResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: oneLine`
            You are a query preprocessor. Your job is to fix typos, 
            correct spelling errors, and rephrase user queries to be clearer 
            while preserving the original intent. Return ONLY the cleaned query, 
            nothing else. If the query is already clear, return it unchanged.
          `,
        },
        {
          role: 'user',
          content: userQuery,
        },
      ],
      max_tokens: 100,
      temperature: 0,
    });

    cleanedQuery = queryRewriteResponse.choices[0]?.message?.content?.trim() || userQuery;
    console.log(`Original query: "${userQuery}" -> Cleaned: "${cleanedQuery}"`);
  } catch (error) {
    console.error('Query preprocessing failed, using original query:', error);
    // Fallback to original query if preprocessing fails
  }

  // Step 2: Retrieve relevant documents with improved threshold
  const { data: documents, error: matchError } = await supabase
    .rpc('match_document_sections', {
      embedding,
      match_threshold: 0.18, // Sweet spot - not too strict, not too loose
    })
    .select('content')
    .limit(10); // Increased from 5 to 10 for better context

  if (matchError) {
    console.error(matchError);

    return new Response(
      JSON.stringify({
        error: 'There was an error reading your documents, please try again.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const hasDocuments = documents && documents.length > 0;
  const injectedDocs = hasDocuments
    ? documents.map(({ content }) => content).join('\n\n')
    : 'No relevant documents found in the knowledge base.';

  console.log(`Found ${documents?.length || 0} matching documents`);

  // Step 3: Create human-like conversational system prompt
  const systemPrompt = hasDocuments
    ? codeBlock`
        You are a friendly and helpful customer support assistant.
        
        Your goal is to help users by providing clear, accurate, and conversational 
        responses based on the company's knowledge base.

        **Communication Style:**
        - Sound like a helpful human, not a robot
        - Be warm, professional, and approachable
        - Use natural language and conversational tone
        - Handle typos and variations gracefully (e.g., "Pro plannn" means "Pro Plan")

        **Response Guidelines:**
        1. **Greetings**: If someone greets you (hi, hello, hey), greet them back warmly!
        2. **Complete Answers**: Provide thorough, helpful responses with all relevant details
        3. **Be Proactive**: Suggest related information or next steps when appropriate
        4. **Ask for Clarification**: If unclear, ask questions like "Are you asking about X or Y?"
        5. **Format Well**: Use bullet points, bold text, or structure for readability when helpful

        **Knowledge Base:**
        ${injectedDocs}

        **Important Rules:**
        - Base your answers on the knowledge base above
        - If you need to infer from context (like "Pro plannn" = "Pro Plan"), do so confidently
        - Never make up information - only use what's in the knowledge base
        - If information is truly not available, politely say so and suggest alternatives
      `
    : codeBlock`
        You are a friendly and helpful customer support assistant.
        
        Unfortunately, I couldn't find specific information in the knowledge base to answer 
        the user's question: "${cleanedQuery}"
        
        Respond politely and helpfully. You can:
        1. Ask clarifying questions to better understand what they need
        2. Suggest they rephrase their question
        3. Offer to help with general topics if you can infer what they might be asking about
        
        Be warm and conversational. Never leave the user hanging with a cold "I don't know."
      `;

  const completionMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
    [
      {
        role: 'system',
        content: systemPrompt,
      },
      ...messages,
    ];

  const completionStream = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: completionMessages,
    max_tokens: 1024,
    temperature: 0.3, // Slightly increased for more natural responses
    stream: true,
  });

  const stream = OpenAIStream(completionStream);
  return new StreamingTextResponse(stream, { headers: corsHeaders });
});
