import { Buffer } from 'node:buffer';
import { createHash, timingSafeEqual } from 'node:crypto';

const privacyHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer'
};

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).protocol !== 'https:' || !env.PREVIEW_PASSWORD) {
      return new Response('Preview unavailable.', { status: 503, headers: privacyHeaders });
    }

    const expected = 'Basic ' + Buffer.from('preview:' + env.PREVIEW_PASSWORD).toString('base64');
    const supplied = request.headers.get('Authorization') || '';
    if (!timingSafeEqual(digest(supplied), digest(expected))) {
      return new Response('Sign in to preview Whisper Transport.', {
        status: 401,
        headers: { ...privacyHeaders, 'WWW-Authenticate': 'Basic realm="Whisper Transport development", charset="UTF-8"' }
      });
    }

    const headers = new Headers(request.headers);
    headers.delete('Authorization');
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    const response = new Response(asset.body, asset);
    for (const [name, value] of Object.entries(privacyHeaders)) response.headers.set(name, value);
    return response;
  }
};
