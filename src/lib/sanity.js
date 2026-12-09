import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';
import { BRAND } from '../config/brand.js';
import { mockProductos } from '../data/mockProductos.js';

const projectId = (import.meta.env.PUBLIC_SANITY_PROJECT_ID || '').trim();
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET || 'production').trim();
const apiVersion = (import.meta.env.PUBLIC_SANITY_API_VERSION || '2025-01-01').trim();

export function isSanityConfigured() {
  return Boolean(
    projectId &&
      projectId !== 'tu_project_id_aqui' &&
      /^[a-z0-9-]+$/.test(projectId)
  );
}

export const sanityClient = isSanityConfigured()
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
    })
  : null;

const builder = sanityClient ? imageUrlBuilder(sanityClient) : null;

export function urlFor(source) {
  if (!builder || !source) return null;
  return builder.image(source);
}

const PRODUCTOS_QUERY = `*[_type == "producto" && defined(nombre) && defined(precio) && count(imagenes) > 0] | order(coalesce(orden, 9999) asc, _createdAt desc) {
  _id,
  nombre,
  precio,
  "categoria": coalesce(categoria->nombre, categoria, "Sin categoría"),
  imagenes[]{
    asset,
    hotspot,
    crop
  },
  "tieneTallas": coalesce(tieneTallas, false),
  tallas,
  etiquetaTalla,
  descripcion,
  "nuevo": coalesce(nuevo, false),
  "agotado": coalesce(agotado, false),
  orden
}`;

const CATEGORIAS_QUERY = `*[_type == "categoria" && defined(nombre)] | order(coalesce(orden, 9999) asc, nombre asc) {
  _id,
  nombre,
  orden
}`;

const RESENAS_QUERY = `*[_type == "resena" && coalesce(aprobada, true) == true && defined(titulo) && defined(comentario)] | order(coalesce(fecha, _createdAt) desc) {
  _id,
  autor,
  titulo,
  comentario,
  imagen{
    asset,
    hotspot,
    crop
  },
  "fecha": coalesce(fecha, _createdAt)
}`;

function sortProductos(items) {
  return [...items].sort((a, b) => {
    const oA = typeof a.orden === 'number' ? a.orden : 9999;
    const oB = typeof b.orden === 'number' ? b.orden : 9999;
    return oA - oB;
  });
}

export async function getProductos() {
  if (!sanityClient) {
    return sortProductos(mockProductos);
  }

  try {
    const docs = await sanityClient.fetch(PRODUCTOS_QUERY);
    if (!Array.isArray(docs)) return sortProductos(mockProductos);

    return docs.map((item) => {
      const imagenes = Array.isArray(item.imagenes)
        ? item.imagenes
            .filter((img) => img && img.asset)
            .slice(0, 5)
            .map((img) => urlFor(img)?.auto('format').width(800).url() || '')
            .filter(Boolean)
        : [];

      const hasSizes = item.tieneTallas === true;
      const tallas =
        hasSizes && Array.isArray(item.tallas)
          ? item.tallas.map((t) => String(t).trim()).filter(Boolean)
          : [];

      return {
        _id: item._id,
        nombre: item.nombre,
        precio: item.precio,
        categoria:
          typeof item.categoria === 'string' && item.categoria.trim()
            ? item.categoria.trim()
            : 'Sin categoría',
        imagenUrl: imagenes[0] || '',
        imagenes,
        tallas,
        etiquetaTalla:
          hasSizes && typeof item.etiquetaTalla === 'string'
            ? item.etiquetaTalla.trim()
            : '',
        descripcion:
          typeof item.descripcion === 'string' ? item.descripcion.trim() : '',
        nuevo: item.nuevo === true,
        agotado: item.agotado === true,
        orden: item.orden ?? null,
      };
    });
  } catch (error) {
    console.warn(
      "[ALEJANDRA'S] Error consultando Sanity; usando mockProductos.js:",
      error instanceof Error ? error.message : error
    );
    return sortProductos(mockProductos);
  }
}

export async function getCategorias() {
  if (!sanityClient) {
    return [...BRAND.defaultCollections];
  }

  const list = [];
  const seen = new Set();

  try {
    const docs = await sanityClient.fetch(CATEGORIAS_QUERY);
    if (Array.isArray(docs)) {
      docs.forEach((doc) => {
        if (typeof doc?.nombre !== 'string') return;
        const clean = doc.nombre.trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        list.push(clean);
      });
    }
  } catch (error) {
    console.warn(
      "[ALEJANDRA'S] No se pudieron cargar categorías desde Sanity:",
      error instanceof Error ? error.message : error
    );
  }

  // Cuando Sanity está conectado, devuelve exclusivamente las categorías creadas en /admin
  return list;
}

export async function getResenas() {
  if (!sanityClient) {
    return [];
  }

  try {
    const docs = await sanityClient.fetch(RESENAS_QUERY);
    if (!Array.isArray(docs)) return [];

    return docs.map((item) => ({
      _id: item._id,
      autor:
        typeof item.autor === 'string' && item.autor.trim()
          ? item.autor.trim()
          : 'Anónimo',
      titulo: typeof item.titulo === 'string' ? item.titulo.trim() : '',
      comentario: typeof item.comentario === 'string' ? item.comentario.trim() : '',
      imagenUrl:
        item.imagen && item.imagen.asset
          ? urlFor(item.imagen)?.auto('format').width(720).url() || ''
          : '',
      fecha: typeof item.fecha === 'string' ? item.fecha : '',
    }));
  } catch (error) {
    console.warn(
      "[ALEJANDRA'S] No se pudieron cargar las reseñas desde Sanity:",
      error instanceof Error ? error.message : error
    );
    return [];
  }
}

