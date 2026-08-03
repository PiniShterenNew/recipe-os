import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { NextResponse } from 'next/server';
import { extractRecipeFromHtml } from '@/lib/recipe-import';

export const runtime = 'nodejs';

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 3;

function blockedIpv4(address: string) {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return true;
  }
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function blockedIpv6(address: string) {
  const normalized = address.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return blockedIpv4(normalized.slice(7));
  }
  return (
    normalized === '::' ||
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  );
}

function blockedAddress(address: string) {
  const version = isIP(address);
  return version === 4
    ? blockedIpv4(address)
    : version === 6
      ? blockedIpv6(address)
      : true;
}

async function validateUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('יש להזין כתובת תקינה');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('ניתן לייבא רק מכתובת http או https');
  }
  if (url.username || url.password) {
    throw new Error('כתובת עם פרטי התחברות אינה נתמכת');
  }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')
  ) {
    throw new Error('לא ניתן לייבא מכתובת מקומית');
  }

  if (isIP(hostname)) {
    if (blockedAddress(hostname)) {
      throw new Error('לא ניתן לייבא מכתובת רשת פרטית');
    }
  } else {
    let addresses;
    try {
      addresses = await lookup(hostname, { all: true, verbatim: true });
    } catch {
      throw new Error('לא הצלחנו למצוא את האתר');
    }
    if (
      addresses.length === 0 ||
      addresses.some(({ address }) => blockedAddress(address))
    ) {
      throw new Error('לא ניתן לייבא מכתובת רשת פרטית');
    }
  }
  return url;
}

async function readLimitedBody(response: Response) {
  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_RESPONSE_BYTES) {
    throw new Error('עמוד המתכון גדול מדי לייבוא');
  }
  if (!response.body) return '';

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error('עמוד המתכון גדול מדי לייבוא');
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

async function fetchPage(source: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let url = await validateUrl(source);
    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
      const response = await fetch(url, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          accept: 'text/html,application/xhtml+xml',
          'user-agent': 'RecipeOS/1.0 Recipe Importer',
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || redirect === MAX_REDIRECTS) {
          throw new Error('האתר הפנה יותר מדי פעמים');
        }
        url = await validateUrl(new URL(location, url).toString());
        continue;
      }
      if (!response.ok) {
        throw new Error('האתר לא החזיר עמוד מתכון זמין');
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) {
        throw new Error('הכתובת אינה מצביעה לעמוד HTML');
      }
      return {
        html: await readLimitedBody(response),
        sourceUrl: url.toString(),
      };
    }
    throw new Error('לא הצלחנו לייבא את המתכון');
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('האתר לא הגיב בזמן');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== 'string') {
      return NextResponse.json(
        { error: 'יש להזין כתובת למתכון' },
        { status: 400 },
      );
    }
    const page = await fetchPage(body.url);
    const recipe = extractRecipeFromHtml(page.html, page.sourceUrl);
    return NextResponse.json({ recipe });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'לא הצלחנו לייבא את המתכון',
      },
      { status: 400 },
    );
  }
}
