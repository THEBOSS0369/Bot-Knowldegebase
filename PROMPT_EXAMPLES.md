# Good Prompt Examples for Your Documents

## ✅ Good Prompts (Specific & Related to Content)

Based on your `roman-empire-2.md` file, try these:

### About Military:
- "What was the structure of the Roman army?"
- "How many soldiers were in the Roman army?"
- "Tell me about the Praetorian Guard"
- "What were the three major divisions of the Roman military?"

### About Economy:
- "How did the Roman economy work?"
- "What was the GDP of the Roman Empire?"
- "Tell me about Roman taxation"
- "How was trade organized in the Roman Empire?"

### About Law & Government:
- "How did Roman law work in the provinces?"
- "What was the process of creating a Roman province?"
- "Tell me about Roman governors"
- "How were taxes collected in the Roman Empire?"

### General but Specific:
- "What can you tell me about the Roman Empire?"
- "Summarize the key aspects of the Roman Empire"
- "What were the main features of Roman administration?"

## ❌ Bad Prompts (Too Vague)

- "Tell me about the data" ❌
- "What's in here?" ❌
- "Explain this" ❌
- "Give me information" ❌

## 💡 Tips for Better Results

1. **Be Specific**: Ask about topics you know are in the document
2. **Use Keywords**: Include terms like "Roman", "Empire", "military", "economy", etc.
3. **Ask Questions**: Frame as questions rather than commands
4. **Wait for Embeddings**: After uploading, wait 10-20 seconds for embeddings to generate

## 🔧 If Still Not Working

If you're still getting "No documents found", the match threshold might be too high. You can lower it in `supabase/functions/chat/index.ts` line 66:

```typescript
match_threshold: 0.7,  // Lower from 0.8 to 0.7 for more matches
```
