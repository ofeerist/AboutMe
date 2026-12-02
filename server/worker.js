import { DurableObject } from 'cloudflare:workers';
import sealed from './vault.json' with { type: 'json' };
import { decode64, encode64, deriveVaultKey, readVault } from './crypto.js';
import { home, login } from './pages.js';

const sessionName = '__Host-portfolio';
const sessionSeconds = 4 * 60 * 60;
const languages = ['ru', 'en', 'kk'];
const mime = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', webp: 'image/webp', png: 'image/png' };
// Each login gets an opaque session ID. Only the Worker can call these methods.
export class PortfolioSession extends DurableObject {
  async start(key) {
    const expires = Date.now() + sessionSeconds * 1000;
    await this.ctx.storage.put('session', { key, expires, edition: sealed.salt });
    await this.ctx.storage.setAlarm(expires);
  }

  async read() {
    const session = await this.ctx.storage.get('session');
    return session && session.expires > Date.now() && session.edition === sealed.salt ? session.key : null;
  }

  async end() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

function cookie(request, name) {
  const prefix = name + '=';
  return request.headers.get('Cookie')?.split(';').map(item => item.trim())
    .find(item => item.startsWith(prefix))?.slice(prefix.length);
}

function language(request, url) {
  const candidates = [url.searchParams.get('lang'), cookie(request, 'portfolio_lang')];
  const preferred = (request.headers.get('Accept-Language') || '').split(',').map(item => {
    const [tag, weight = 'q=1'] = item.trim().split(/;\s*/);
    return { lang: tag.toLowerCase().split('-')[0], q: Number(weight.slice(2)) };
  }).filter(item => item.q > 0).sort((a, b) => b.q - a.q);
  return candidates.concat(preferred.map(item => item.lang)).find(lang => languages.includes(lang)) || 'ru';
}

function currentSession(request, env) {
  const id = cookie(request, sessionName);
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return null;
  try {
    return env.SESSIONS.get(env.SESSIONS.idFromString(id));
  } catch {
    return null;
  }
}

let opened;
async function openVault(key) {
  if (opened?.key === key) return opened.files;
  const files = await readVault(sealed, decode64(key));
  opened = { key, files };
  return files;
}

async function authenticate(form) {
  if (form.get('username') !== 'reviewer') return null;
  const raw = await deriveVaultKey(form.get('password') || '', decode64(sealed.salt));
  const key = encode64(raw);
  try {
    // AES-GCM verifies the authentication tag before releasing any plaintext.
    await openVault(key);
    return key;
  } catch (error) {
    if (error.name === 'OperationError') return null;
    throw error;
  }
}

// Bound streamed input as well as requests that supply Content-Length.
async function loginFields(request) {
  const reader = request.body?.getReader();
  if (!reader) return new URLSearchParams();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) return new URLSearchParams(body + decoder.decode());
    size += value.length;
    if (size > 4096) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

function sessionCookie(value, seconds) {
  return sessionName + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + seconds;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const page = ['/', '/index.html', '/login', '/logout', '/private', '/private/'].includes(path);
    if (!page && !path.startsWith('/private/')) return env.ASSETS.fetch(request);
    const lang = language(request, url);
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      'Content-Language': lang,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Vary': 'Cookie, Accept-Language',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
    });
    if (path !== '/' && path !== '/index.html') headers.set('X-Robots-Tag', 'noindex, noarchive');
    if (page && languages.includes(url.searchParams.get('lang'))) {
      headers.append('Set-Cookie', 'portfolio_lang=' + lang + '; Path=/; Max-Age=31536000; Secure; SameSite=Lax');
    }
    function reply(body, status = 200, type = 'text/html; charset=utf-8') {
      headers.set('Content-Type', type);
      return new Response(request.method === 'HEAD' ? null : body, { status, headers });
    }
    function redirect(target, fragment = '') {
      headers.set('Location', target + '?lang=' + lang + fragment);
      return reply(null, 303);
    }

    const read = request.method === 'GET' || request.method === 'HEAD';
    if (!read) {
      if (request.method !== 'POST' || (path !== '/login' && path !== '/logout')) {
        headers.set('Allow', path === '/logout' ? 'POST' : path === '/login' ? 'GET, HEAD, POST' : 'GET, HEAD');
        return reply(null, 405);
      }
      if (request.headers.get('Origin') !== url.origin) return reply(null, 403);
      if (path === '/logout') {
        await currentSession(request, env)?.end();
        headers.append('Set-Cookie', sessionCookie('', 0));
        return redirect('/');
      }
      if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return reply(null, 415);
      const ip = request.headers.get('CF-Connecting-IP') || 'local';
      if (!(await env.LOGIN_LIMIT.limit({ key: ip })).success) {
        headers.set('Retry-After', '60');
        return reply(login(lang, 'limited'), 429);
      }
      const form = await loginFields(request);
      if (!form) return reply(null, 413);
      const key = await authenticate(form);
      if (!key) return reply(login(lang, 'invalid'), 401);
      const id = env.SESSIONS.newUniqueId();
      await env.SESSIONS.get(id).start(key);
      headers.append('Set-Cookie', sessionCookie(id.toString(), sessionSeconds));
      return redirect('/');
    }

    if (path === '/logout') {
      headers.set('Allow', 'POST');
      return reply(null, 405);
    }
    const key = await currentSession(request, env)?.read();
    if (path === '/' || path === '/index.html') {
      if (!key) return reply(home(lang));
      headers.set('X-Robots-Tag', 'noindex, noarchive');
      const files = await openVault(key);
      const content = JSON.parse(new TextDecoder().decode(decode64(files['content.json'])));
      return reply(home(lang, content));
    }
    if (path === '/login') return key ? redirect('/') : reply(login(lang));
    if (page) return key ? redirect('/', '#private-projects') : redirect('/login');
    if (!key) return reply(null, 401);
    const files = await openVault(key);
    const name = path.slice('/private/'.length);
    const type = mime[name.split('.').pop()];
    if (!type || !Object.hasOwn(files, name)) return reply(null, 404);
    return reply(decode64(files[name]), 200, type);
  }
};
