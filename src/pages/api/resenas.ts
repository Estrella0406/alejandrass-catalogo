import type { APIRoute } from 'astro';
import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';

export const prerender = false;

const MIN_TITULO = 2;
const MAX_TITULO = 25;
const MIN_COMENTARIO = 3;
const MAX_COMENTARIO = 60;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
]);

// Rate limit simple en memoria por IP (5 envíos cada 10 minutos por instancia)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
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

/**
 * Sanitiza texto plano eliminando bloques <script>/<style>, etiquetas HTML,
 * caracteres de control y espacios excesivos para evitar XSS.
 */
function sanitizePlainText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

function getSanityWriteClient() {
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
  const token = (
    import.meta.env.SANITY_API_WRITE_TOKEN ||
    process.env.SANITY_API_WRITE_TOKEN ||
    ''
  ).trim();

  if (!projectId || !token) {
    return null;
  }

  return createClient({
    projectId,
    dataset,
    apiVersion,
    token,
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

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Validación same-origin compatible con proxy de Vercel (x-forwarded-host)
  const originHeader = request.headers.get('origin');
  const forwardedHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (originHeader && forwardedHost) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      if (originHost !== forwardedHost) {
        return jsonResponse({ ok: false, error: 'Origen no permitido.' }, 403);
      }
    } catch {
      return jsonResponse({ ok: false, error: 'Origen no válido.' }, 403);
    }
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    clientAddress ||
    'unknown';

  if (isRateLimited(ip)) {
    return jsonResponse(
      { ok: false, error: 'Has enviado varias reseñas hace poco. Intenta de nuevo en unos minutos.' },
      429
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ ok: false, error: 'Formato de envío no válido.' }, 400);
  }

  // Campo oculto honeypot anti-bots: si viene relleno, fingir éxito sin guardar nada
  const honeypot = String(formData.get('website') || '').trim();
  if (honeypot.length > 0) {
    return jsonResponse({ ok: true }, 200);
  }

  const tituloClean = sanitizePlainText(formData.get('titulo'), MAX_TITULO);
  const comentarioClean = sanitizePlainText(formData.get('comentario'), MAX_COMENTARIO);
  const rawRating = Number(formData.get('calificacion'));
  const calificacion = Number.isFinite(rawRating)
    ? Math.min(5, Math.max(1, Math.round(rawRating)))
    : 5;

  if (tituloClean.length < MIN_TITULO || tituloClean.length > MAX_TITULO) {
    return jsonResponse(
      {
        ok: false,
        error: `El título corto debe tener entre ${MIN_TITULO} y ${MAX_TITULO} caracteres.`,
      },
      400
    );
  }

  if (comentarioClean.length < MIN_COMENTARIO || comentarioClean.length > MAX_COMENTARIO) {
    return jsonResponse(
      {
        ok: false,
        error: `El comentario debe tener entre ${MIN_COMENTARIO} y ${MAX_COMENTARIO} caracteres.`,
      },
      400
    );
  }

  const writeClient = getSanityWriteClient();
  if (!writeClient) {
    return jsonResponse(
      {
        ok: false,
        error:
          'El envío de reseñas aún no está activado en el servidor (falta SANITY_API_WRITE_TOKEN).',
      },
      503
    );
  }

  // Validar y subir imagen opcional (máximo 2MB)
  let imageField:
    | { _type: 'image'; asset: { _type: 'reference'; _ref: string } }
    | undefined;
  let uploadedImageUrl = '';

  const maybeFile = formData.get('imagen');
  if (maybeFile instanceof File && maybeFile.size > 0) {
    if (maybeFile.size > MAX_IMAGE_BYTES) {
      return jsonResponse(
        { ok: false, error: 'La foto no puede superar los 2 MB.' },
        413
      );
    }

    const mime = (maybeFile.type || '').toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(mime)) {
      return jsonResponse(
        { ok: false, error: 'Solo se permiten imágenes en formato JPG, PNG o WebP.' },
        400
      );
    }

    try {
      const arrayBuf = await maybeFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const safeFilename = (maybeFile.name || 'resena.jpg')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 64);

      const asset = await writeClient.assets.upload('image', buffer, {
        filename: safeFilename,
        contentType: mime,
      });

      imageField = {
        _type: 'image',
        asset: {
          _type: 'reference',
          _ref: asset._id,
        },
      };

      const builder = imageUrlBuilder(writeClient);
      uploadedImageUrl = builder.image(imageField).auto('format').width(720).url() || '';
    } catch (err) {
      console.error("[ALEJANDRA'S] Error subiendo imagen de reseña:", err);
      return jsonResponse(
        { ok: false, error: 'No se pudo subir la imagen. Intenta con otra foto.' },
        500
      );
    }
  }

  const fecha = new Date().toISOString();

  try {
    const created = await writeClient.create({
      _type: 'resena',
      titulo: tituloClean,
      comentario: comentarioClean,
      calificacion,
      ...(imageField ? { imagen: imageField } : {}),
      aprobada: true,
      fecha,
    });

    return jsonResponse(
      {
        ok: true,
        resena: {
          _id: created._id,
          titulo: tituloClean,
          comentario: comentarioClean,
          calificacion,
          imagenUrl: uploadedImageUrl,
          fecha,
        },
      },
      201
    );
  } catch (err) {
    console.error("[ALEJANDRA'S] Error guardando reseña en Sanity:", err);
    return jsonResponse(
      { ok: false, error: 'No se pudo guardar tu reseña en este momento. Intenta más tarde.' },
      500
    );
  }
};

