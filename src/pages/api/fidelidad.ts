import type { APIRoute } from 'astro';
import { createClient } from '@sanity/client';

export const prerender = false;

// Rate limit simple en memoria por IP (20 consultas cada 5 minutos por instancia)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const rateBucket = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = (rateBucket.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    rateBucket.set(ip, prev);
    return true;
  }
  prev.push(now);
  rateBucket.set(ip, prev);
  return false;
}

function sanitizeCode(raw: string | null): string {
  if (!raw) return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

function getSanityReadClient() {
  const projectId = (
    import.meta.env.PUBLIC_SANITY_PROJECT_ID ||
    process.env.PUBLIC_SANITY_PROJECT_ID ||
    ''
  ).trim();
  const dataset = (
    import.meta.env.PUBLIC_SANITY_DATASET ||
    process.env.PUBLIC_SANITY_DATASET ||
    'production'
  ).trim();
  const apiVersion = (
    import.meta.env.PUBLIC_SANITY_API_VERSION ||
    process.env.PUBLIC_SANITY_API_VERSION ||
    '2025-01-01'
  ).trim();

  if (!projectId) return null;

  return createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
  });
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

// Proyección estricta: nunca devuelve notas internas ni otros documentos
const FIDELIDAD_QUERY = `*[_type == "tarjetaFidelidad" && upper(codigo) == $codigo][0]{
  codigo,
  cliente,
  "sellos": coalesce(sellos, 0),
  "premio5Canjeado": coalesce(premio5Canjeado, false),
  "premio10Canjeado": coalesce(premio10Canjeado, false)
}`;

export const GET: APIRoute = async ({ url, request, clientAddress }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    clientAddress ||
    'unknown';

  if (isRateLimited(ip)) {
    return jsonResponse(
      { ok: false, error: 'Demasiadas consultas seguidas. Intenta de nuevo en unos minutos.' },
      429
    );
  }

  const codigo = sanitizeCode(url.searchParams.get('codigo'));
  if (codigo.length < 3) {
    return jsonResponse(
      { ok: false, error: 'Ingresa un código válido (ej: ALE-849).' },
      400
    );
  }

  const client = getSanityReadClient();
  if (!client) {
    return jsonResponse(
      { ok: false, error: 'El servicio de fidelidad no está configurado en el servidor.' },
      503
    );
  }

  try {
    const doc = await client.fetch(FIDELIDAD_QUERY, { codigo });
    if (!doc || !doc.codigo) {
      return jsonResponse(
        {
          ok: false,
          error: 'No encontramos ninguna tarjeta con ese código. Verifica que esté bien escrito.',
        },
        404
      );
    }

    const sellos = Math.min(10, Math.max(0, Math.round(Number(doc.sellos) || 0)));

    return jsonResponse(
      {
        ok: true,
        tarjeta: {
          codigo: String(doc.codigo).toUpperCase(),
          cliente: String(doc.cliente || '').trim(),
          sellos,
          premio5Canjeado: doc.premio5Canjeado === true,
          premio10Canjeado: doc.premio10Canjeado === true,
        },
      },
      200
    );
  } catch (err) {
    console.error("[ALEJANDRA'S] Error consultando tarjeta de fidelidad:", err);
    return jsonResponse(
      { ok: false, error: 'No se pudo consultar tu tarjeta en este momento. Intenta más tarde.' },
      500
    );
  }
};

