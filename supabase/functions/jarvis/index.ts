const siteOrigin = 'https://krishnasharma09008-hub.github.io';
const allowedOrigins = new Set([siteOrigin]);
const DAILY_MESSAGE_LIMIT = 20;
const GLOBAL_DAILY_MESSAGE_LIMIT = 100;

const gameCatalog = {
  'ninja-clash': { title: 'Ninja Clash' },
  'neon-siege': { title: 'Neon Siege' }
} as const;

type GameId = keyof typeof gameCatalog;
type ChatMessage = { role: 'user' | 'assistant'; content: string };

function corsHeaders(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin || siteOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function jsonResponse(origin: string, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function isGameId(value: unknown): value is GameId {
  return typeof value === 'string' && Object.hasOwn(gameCatalog, value);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  if (origin && !allowedOrigins.has(origin)) {
    return new Response('Origin not allowed', { status: 403 });
  }
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) });
  }
  if (request.method !== 'POST') {
    return jsonResponse(origin, 405, { error: 'Use POST to message Jarvis.' });
  }

  const authorization = request.headers.get('authorization') ?? '';
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!bearer) return jsonResponse(origin, 401, { error: 'Sign in to use Jarvis.' });

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const openAiKey = Deno.env.get('OPENAI_API_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('Jarvis is missing Supabase runtime configuration or its private quota key.');
    return jsonResponse(origin, 503, { error: 'Jarvis authentication is not configured.' });
  }
  if (!openAiKey) {
    console.error('Jarvis AI provider key is not configured.');
    return jsonResponse(origin, 503, { error: 'Jarvis AI is not configured yet.' });
  }

  let requestBody: string;
  try {
    requestBody = await request.text();
  } catch {
    return jsonResponse(origin, 400, { error: 'Could not read the chat request.' });
  }
  if (new TextEncoder().encode(requestBody).byteLength > 24_000) {
    return jsonResponse(origin, 413, { error: 'That conversation is too long. Start a new message.' });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(requestBody);
  } catch {
    return jsonResponse(origin, 400, { error: 'Send a valid JSON chat request.' });
  }

  if (!payload || typeof payload !== 'object' || !('messages' in payload) ||
      !Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > 12) {
    return jsonResponse(origin, 400, { error: 'Send up to 12 recent chat messages.' });
  }
  const messages = payload.messages as ChatMessage[];
  const validMessages = messages.every((message) =>
    message !== null &&
    typeof message === 'object' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= 1600
  );
  if (!validMessages || messages[messages.length - 1].role !== 'user') {
    return jsonResponse(origin, 400, { error: 'The chat message format is not valid.' });
  }

  let userResponse: Response;
  try {
    userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: authorization },
      signal: AbortSignal.timeout(8000)
    });
  } catch {
    return jsonResponse(origin, 503, { error: 'Jarvis could not verify your account. Try again shortly.' });
  }
  if (!userResponse.ok) return jsonResponse(origin, 401, { error: 'Your sign-in expired. Sign in again to use Jarvis.' });

  let user: { id?: unknown };
  try {
    user = await userResponse.json();
  } catch {
    return jsonResponse(origin, 503, { error: 'Jarvis could not verify your account. Try again shortly.' });
  }
  if (typeof user.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(user.id)) {
    return jsonResponse(origin, 401, { error: 'Your account could not be verified. Sign in again.' });
  }

  let quotaResponse: Response;
  try {
    quotaResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_jarvis_daily_quota`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_user_id: user.id }),
      signal: AbortSignal.timeout(8000)
    });
  } catch {
    return jsonResponse(origin, 503, { error: 'Jarvis usage limits could not be checked. Try again shortly.' });
  }
  if (!quotaResponse.ok) {
    console.error('Jarvis quota service returned status:', quotaResponse.status);
    return jsonResponse(origin, 503, { error: 'Jarvis usage limits could not be checked. Try again shortly.' });
  }
  let quotaResult: unknown;
  try {
    quotaResult = await quotaResponse.json();
  } catch {
    return jsonResponse(origin, 503, { error: 'Jarvis usage limits could not be checked. Try again shortly.' });
  }
  if (quotaResult !== 'allowed' && quotaResult !== 'user_limit' && quotaResult !== 'global_limit') {
    return jsonResponse(origin, 503, { error: 'Jarvis usage limits returned an invalid response.' });
  }
  if (quotaResult !== 'allowed') {
    const now = new Date();
    const secondsUntilUtcReset = Math.ceil(
      (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime()) / 1000
    );
    const error = quotaResult === 'user_limit'
      ? `You have reached Jarvis’s limit of ${DAILY_MESSAGE_LIMIT} messages for today. Please try again tomorrow.`
      : `Jarvis has reached its daily public limit of ${GLOBAL_DAILY_MESSAGE_LIMIT} messages. Please try again tomorrow.`;
    return new Response(JSON.stringify({
      error
    }), {
      status: 429,
      headers: {
        ...corsHeaders(origin),
        'Content-Type': 'application/json; charset=utf-8',
        'Retry-After': String(secondsUntilUtcReset)
      }
    });
  }

  const systemPrompt = [
    'You are Jarvis, the friendly AI companion for NEXO GAMES.',
    'Answer naturally and helpfully. You can chat generally, explain the NEXO website and its games, and recommend games.',
    'You have exactly one site action: open_game. Use it only when the user clearly asks to open or play one of the listed games.',
    'Never claim you opened a game or performed an action. The site will ask the user to confirm by tapping an Open button.',
    'Do not claim access to accounts, passwords, private data, the user device, external websites, payments, or arbitrary automation.',
    'Never ask for passwords, API keys, or other secrets. Keep replies concise and support English or Hindi/Hinglish.'
  ].join(' ');

  const model = Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini';
  let aiResponse: Response;
  try {
    aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        tools: [{
          type: 'function',
          function: {
            name: 'open_game',
            description: 'Offer to open one of the NEXO GAMES titles after the user clearly asks to play or open it.',
            strict: true,
            parameters: {
              type: 'object',
              properties: {
                game_id: { type: 'string', enum: ['ninja-clash', 'neon-siege'] }
              },
              required: ['game_id'],
              additionalProperties: false
            }
          }
        }],
        tool_choice: 'auto',
        parallel_tool_calls: false,
        max_tokens: 500,
        temperature: 0.6
      }),
      signal: AbortSignal.timeout(20_000)
    });
  } catch {
    return jsonResponse(origin, 502, { error: 'Jarvis could not reach its AI service. Try again shortly.' });
  }

  if (!aiResponse.ok) {
    console.error('Jarvis AI provider returned status:', aiResponse.status);
    if (aiResponse.status === 429) return jsonResponse(origin, 429, { error: 'Jarvis is busy right now. Try again in a moment.' });
    return jsonResponse(origin, 502, { error: 'Jarvis AI could not answer this message.' });
  }

  let result: {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{ function?: { name?: string; arguments?: string } }>;
      };
    }>;
  };
  try {
    result = await aiResponse.json();
  } catch {
    return jsonResponse(origin, 502, { error: 'Jarvis received an invalid response from its AI service.' });
  }

  const message = result.choices?.[0]?.message;
  const toolCall = message?.tool_calls?.[0];
  if (toolCall?.function?.name === 'open_game') {
    let args: { game_id?: unknown } = {};
    try {
      args = JSON.parse(toolCall.function.arguments ?? '{}');
    } catch {
      return jsonResponse(origin, 502, { error: 'Jarvis returned an invalid game action.' });
    }
    if (!isGameId(args.game_id)) return jsonResponse(origin, 502, { error: 'Jarvis chose an unavailable game.' });
    const game = gameCatalog[args.game_id];
    return jsonResponse(origin, 200, {
      reply: `I found ${game.title}. Tap below if you want to open it.`,
      action: { kind: 'open_game', gameId: args.game_id }
    });
  }

  const reply = typeof message?.content === 'string' ? message.content.trim() : '';
  if (!reply) return jsonResponse(origin, 502, { error: 'Jarvis returned an empty reply. Try asking another way.' });
  return jsonResponse(origin, 200, { reply });
});
