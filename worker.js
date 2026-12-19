export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    headers.set('Content-Security-Policy-Report-Only', "default-src 'self'; script-src 'self' 'unsafe-inline' https://cloud.umami.is https://comment.nyxel.me; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; connect-src 'self' https: wss:; frame-src 'self' https://comment.nyxel.me; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
};
