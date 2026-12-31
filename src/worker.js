import { encryptText, decryptText } from './crypto.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const auth = request.headers.get('Authorization');
      if (env.ADMIN_PASSWORD && auth !== `Bearer ${env.ADMIN_PASSWORD}`) {
        return json({ error: 'Unauthorized' }, 401);
      }

      if (url.pathname === '/api/settings/save-keys' && request.method === 'POST') {
        const body = await request.json();
        const { platform, clientId, clientSecret, accessToken, refreshToken } = body;
        const encKey = env.ENCRYPTION_KEY;
        await env.DB.prepare(
          `INSERT INTO platform_credentials (id, platform, client_id_encrypted, client_secret_encrypted, access_token_encrypted, refresh_token_encrypted, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(platform) DO UPDATE SET
             client_id_encrypted = excluded.client_id_encrypted,
             client_secret_encrypted = excluded.client_secret_encrypted,
             access_token_encrypted = excluded.access_token_encrypted,
             refresh_token_encrypted = excluded.refresh_token_encrypted,
             updated_at = datetime('now')`
        ).bind(
          crypto.randomUUID(),
          platform,
          await encryptText(clientId, encKey),
          await encryptText(clientSecret, encKey),
          await encryptText(accessToken, encKey),
          await encryptText(refreshToken, encKey)
        ).run();
        return json({ success: true, message: `${platform} keys saved securely` });
      }

      if (url.pathname === '/api/posts' && request.method === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT * FROM scheduled_posts WHERE status != 'deleted' ORDER BY scheduled_at ASC`
        ).all();
        return json({ posts: results });
      }

      if (url.pathname === '/api/posts' && request.method === 'POST') {
        const body = await request.json();
        const id = crypto.randomUUID();
        await env.DB.prepare(
          `INSERT INTO scheduled_posts (id, media_url, cover_image_url, scheduled_at, status, platforms, captions)
           VALUES (?, ?, ?, ?, 'scheduled', ?, ?)`
        ).bind(
          id,
          body.mediaUrl,
          body.coverImageUrl || null,
          body.scheduledAt,
          JSON.stringify(body.platforms),
          JSON.stringify(body.captions)
        ).run();
        return json({ success: true, id });
      }

      if (url.pathname.startsWith('/api/posts/') && request.method === 'DELETE') {
        const id = url.pathname.split('/').pop();
        await env.DB.prepare(`UPDATE scheduled_posts SET status = 'deleted' WHERE id = ? AND status = 'scheduled'`).bind(id).run();
        return json({ success: true });
      }

      return json({ error: 'Not found' }, 404);
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const now = new Date().toISOString();
    const { results } = await env.DB.prepare(
      `SELECT * FROM scheduled_posts WHERE status = 'scheduled' AND scheduled_at <= ?`
    ).bind(now).all();

    for (const post of results) {
      await env.DB.prepare(`UPDATE scheduled_posts SET status = 'posted' WHERE id = ?`).bind(post.id).run();
    }
  }
};
