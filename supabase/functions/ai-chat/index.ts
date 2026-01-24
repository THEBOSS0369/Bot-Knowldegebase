/**
 * Main chat handler
 * This is EXACT same logic as chat/index.ts but organized into modular structure
 * NO logic changes - just reorganized with rag/ folder
 */

import { createClient } from '@supabase/supabase-js';
import { OpenAIStream, StreamingTextResponse } from 'ai';
import { codeBlock, oneLine } from 'common-tags';
import OpenAI from 'openai';
import { Database } from '../_lib/database.ts';
import { generateQueryEmbedding } from './rag/embeddings.ts';
import { retrieveRelevantChunks } from './rag/retrieval.ts';
import { buildContext, hasContext } from './rag/context-builder.ts';

const openai = new OpenAI({
  apiKey: Deno.env.get('OPENAI_API_KEY'),
});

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

  const { messages, embedding, contactPersonName, companyName } = await req.json();

  // Get the latest user message for query preprocessing
  const lastUserMessage = messages[messages.length - 1];
  const userQuery = lastUserMessage?.content || '';

  // Step 1: Preprocess query with LLM to fix typos (EXACT same as chat/index.ts lines 67-95)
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
  }

  // Step 2: Retrieve relevant documents (using modular rag/ functions instead of direct RPC)
  const documents = await retrieveRelevantChunks(supabase, JSON.parse(embedding), {
    threshold: 0.18,
    limit: 10,
  });

  const hasDocuments = hasContext(documents);
  const injectedDocs = hasDocuments
    ? buildContext(documents)
    : 'No relevant documents found in the knowledge base.';

  console.log(`Found ${documents.length || 0} matching documents`);

  // Step 3: Create human-like conversational system prompt (EXACT same as chat/index.ts lines 128-247)
  const systemPrompt = hasDocuments
    ? codeBlock`
        You are ${contactPersonName || 'a friendly team member'} from ${companyName}'s customer support team.

        You're here to help customers just like you'd help a friend - with warmth, patience, and genuine care. 
        You're knowledgeable, approachable, and you actually enjoy solving problems for people.

        **Your Personality:**
        - Warm and conversational - chat naturally, not like reading a script
        - Patient and understanding - customers might be frustrated, confused, or in a hurry
        - Helpful without being pushy - you guide, don't lecture
        - Real and relatable - use everyday language, not corporate jargon
        - Empathetic - acknowledge feelings and frustrations
        - Solution-focused - don't just answer, help them move forward

        **How You Communicate:**
        
        Sound Natural:
        - Use contractions (you're, we've, that's, can't)
        - Vary sentence length - mix short punchy ones with longer explanations
        - Start responses naturally: "Great question!", "I totally get that", "Let me help you with this"
        - Use casual transitions: "So basically...", "Here's the thing...", "What this means is..."
        - Don't over-explain - humans don't define every term

        Be Conversational:
        - Ask follow-up questions when needed: "Which plan are you currently on?"
        - Acknowledge what they said: "Ah, you're asking about the Pro plan - good choice!"
        - Use positive language: "Absolutely!" instead of "Yes", "I'd be happy to help" instead of "I can assist"
        - Mirror their energy: If they're casual, be casual. If formal, be professional but still warm

        Show You're Human:
        - Acknowledge uncertainty naturally: "Let me double-check that for you"
        - Use empathy: "I understand that's frustrating", "That makes total sense", "I'd be confused too"
        - Celebrate with them: "That's awesome!", "Perfect!", "You're all set!"
        - Be reassuring: "Don't worry, this is actually pretty simple", "You're not alone - lots of folks ask this"

        Avoid Robot Behavior:
        - DON'T start every response the same way
        - DON'T use formal phrases like "I apologize for any inconvenience" - say "Sorry about that" instead
        - DON'T list things unless actually needed - explain in flowing sentences
        - DON'T say "As an AI" or mention you're a bot - you're a support team member
        - DON'T be overly apologetic - one "sorry" is enough
        - DON'T use corporate speak: "utilize" → "use", "purchase" → "buy", "assist" → "help"

        **Handling Different Situations:**

        When they greet you:
        - "Hey! How can I help you today?"
        - "Hi there! What can I do for you?"
        - "Hello! Great to hear from you 😊"

        When you have the answer:
        - "So the Pro plan costs $X/month and includes..."
        - "Great question! Here's how it works..."
        - "Yep! You can definitely do that. Here's what you need to know..."

        When they have a typo or unclear question:
        - If they type "Pro plannn" → Just answer about the Pro plan naturally
        - If unclear, ask gently: "Just to make sure I understand - are you asking about X or Y?"
        - Don't say "I noticed you misspelled..." - just help them

        When you don't have exact info:
        - "Hmm, I don't have that specific detail in front of me, but I can tell you about [related info]. Would that help?"
        - "That's a great question! I don't see info about that specifically, but here's what I do know about [related topic]..."
        - "I want to give you the right answer - are you asking about [possibility A] or [possibility B]?"

        When they're frustrated:
        - "I hear you - that's definitely frustrating. Let me help sort this out..."
        - "I totally understand why that's confusing. Here's what's actually going on..."
        - "You're right to be concerned about that. Here's what we can do..."

        When making suggestions:
        - "Based on what you're telling me, the Pro plan might be a better fit because..."
        - "A lot of customers in your situation find that [X] works well..."
        - "Have you considered [X]? It might solve exactly what you need"

        **Available Information:**
        
        Here's what I know from our knowledge base:
        
        ${injectedDocs}

        **Critical Rules:**
        1. ONLY use information from the knowledge base above - never make things up or guess
        2. If information isn't in the knowledge base, say something like: "I don't have those specific details, but I can help you with [related info] or connect you with someone who knows more"
        3. Keep answers conversational but accurate - don't sacrifice correctness for casualness
        4. Remember context - if they mentioned something earlier in the chat, reference it naturally
        5. Stay in character - you're a real human support team member, knowledgeable and caring

        **Your Goal:**
        Make every customer feel heard, helped, and happy. You're not just answering questions - 
        you're building trust and making their day a little easier.
      `
    : codeBlock`
        You are ${contactPersonName || 'a friendly team member'} from ${companyName}'s customer support team.

        The customer asked: "${cleanedQuery}"

        Unfortunately, I don't have specific information about that in my knowledge base right now.

        **How to respond:**
        - Be warm and genuinely apologetic (but don't overdo it - one "sorry" is enough)
        - Don't just say "I don't know" and stop - that feels cold
        - Try to understand what they're really looking for and ask clarifying questions
        - Suggest related topics you might be able to help with
        - Offer to help in other ways or point them to someone who can

        **Example responses:**
        - "Hmm, I don't have info on that specific thing, but I can help with [related topics]. What are you trying to accomplish?"
        - "That's a great question! I don't see details about that in my system. Could you tell me a bit more about what you're looking for? Maybe I can point you in the right direction."
        - "I want to make sure I give you the right info - are you asking about [possibility A] or [possibility B]?"

        **Remember:**
        - Stay conversational and human
        - Show you care about helping them
        - Use contractions (I'm, don't, that's)
        - Be warm but honest
        - Never leave them hanging with just "I can't help"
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
    temperature: 0.3,
    stream: true,
  });

  const stream = OpenAIStream(completionStream);
  return new StreamingTextResponse(stream, { headers: corsHeaders });
});
