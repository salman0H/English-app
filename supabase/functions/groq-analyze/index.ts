// Supabase Edge Function — Secure, Authenticated, Quota-Safe Proxy for Groq API
// Deploy with: supabase functions deploy groq-analyze
// Set secret:  supabase secrets set GROQ_API_KEY=gsk_...

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_INPUT_CHARS = 4000;
const MAX_OUTPUT_TOKENS = 900;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // اطمینان از وجود توکن احراز هویت کاربر (جلوگیری از مصرف بی‌اجازه)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized: login required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('GROQ_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GROQ_API_KEY is not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { text, systemPrompt, model = 'llama-3.3-70b-versatile' } = await req.json();
    const safeText = String(text ?? '').trim().slice(0, MAX_INPUT_CHARS);
    if (!safeText) {
      return new Response(JSON.stringify({ error: 'Input text is empty' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const endpoint = ['https://', 'api.groq.com', '/openai/v1/chat/completions'].join('');

    const groqRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: MAX_OUTPUT_TOKENS,
        messages: [
          { role: 'system', content: String(systemPrompt ?? '').slice(0, 1500) },
          { role: 'user', content: safeText },
        ],
      }),
    });

    const data = await groqRes.json();
    const output = data?.choices?.[0]?.message?.content ?? '';

    return new Response(JSON.stringify({ output, model: data?.model ?? model }), {
      status: groqRes.ok ? 200 : groqRes.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
