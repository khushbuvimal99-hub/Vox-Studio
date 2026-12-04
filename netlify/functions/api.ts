import {
  getHealthPayload,
  analyzeScriptPayload,
  generateVoicePersonaPayload,
  generateTtsPayload,
} from '../../server/geminiService';

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  // Support both /api/* and /.netlify/functions/api/*
  const route = url.pathname
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '');

  try {
    if (req.method === 'GET' && (route === '/health' || route === '' || route === '/')) {
      const result = getHealthPayload();
      return jsonResponse(result.status, result.body);
    }

    if (req.method === 'POST') {
      const payload = await req.json().catch(() => ({}));

      if (route === '/analyze-script') {
        const result = await analyzeScriptPayload(payload);
        return jsonResponse(result.status, result.body);
      }

      if (route === '/generate-voice-persona') {
        const result = await generateVoicePersonaPayload(payload);
        return jsonResponse(result.status, result.body);
      }

      if (route === '/tts/generate') {
        const result = await generateTtsPayload(payload);
        return jsonResponse(result.status, result.body);
      }
    }

    return jsonResponse(404, { error: `API route not found: ${url.pathname}` });
  } catch (error: any) {
    console.error('Netlify function error:', error);
    return jsonResponse(500, {
      error: error?.message || 'Internal server error.',
    });
  }
};

export const config = {
  path: '/api/*',
};
