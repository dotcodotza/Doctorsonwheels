import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Providers + free-tier keys (set as Supabase secrets). Rotation happens on 429/402.
const PROVIDERS = [
  { name: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', key: Deno.env.get('GROQ_API_KEY') },
  { name: 'cerebras', url: 'https://api.cerebras.ai/v1/chat/completions', model: 'llama3.1-70b', key: Deno.env.get('CEREBRAS_API_KEY') },
  { name: 'mistral', url: 'https://api.mistral.ai/v1/chat/completions', model: 'mistral-small-latest', key: Deno.env.get('MISTRAL_API_KEY') },
  { name: 'openrouter', url: 'https://openrouter.ai/api/v1/chat/completions', model: 'meta-llama/llama-3.1-8b-instruct:free', key: Deno.env.get('OPENROUTER_API_KEY') },
].filter(p => p.key)

const handler = async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const { session_id, message, history = [] } = await req.json()

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // Persist user message
  if (session_id) {
    await supabase.from('chat_messages').insert({ session_id, role: 'user', content: message })
  }

  const messages = [
    { role: 'system', content: 'You are Doc1, a medical triage assistant. Be concise, safe, and recommend seeing a clinician for serious symptoms.' },
    ...history,
    { role: 'user', content: message },
  ]

  let lastError = ''
  for (const p of PROVIDERS) {
    try {
      const res = await fetch(p.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
        body: JSON.stringify({ model: p.model, messages, temperature: 0.4 }),
      })
      if (res.status === 429 || res.status === 402) { lastError = `${p.name} rate limited`; continue }
      if (!res.ok) { lastError = `${p.name} ${res.status}`; continue }
      const data = await res.json()
      const reply = data.choices?.[0]?.message?.content ?? 'No response.'
      if (session_id) {
        await supabase.from('chat_messages').insert({ session_id, role: 'assistant', content: reply, provider: p.name })
      }
      return new Response(JSON.stringify({ reply, provider: p.name }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    } catch (e) {
      lastError = String(e)
    }
  }
  return new Response(JSON.stringify({ error: 'All providers exhausted', detail: lastError }), { status: 502, headers: { 'Content-Type': 'application/json' } })
}

Deno.serve(handler)
