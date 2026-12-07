import { BRAND } from '../config/brand.js';

/**
 * Formatea precios igual que las capturas de referencia:
 * 14.5 -> "14,50$" | 6 -> "6$" | 8.99 -> "8,99$"
 * @param {number} precio
 * @returns {string}
 */
export function formatPrecio(precio) {
  const num = Number(precio);
  if (!Number.isFinite(num)) return '0$';
  if (Number.isInteger(num)) return `${num}$`;
  return `${num.toFixed(2).replace('.', ',')}$`;
}

/**
 * Enlace general a WhatsApp.
 * @param {string} [mensaje]
 */
export function buildGeneralWhatsAppUrl(
  mensaje = `Hola ${BRAND.handle} 🖤 quisiera hacer una consulta sobre la tienda.`
) {
  return `${BRAND.whatsappUrl}?text=${encodeURIComponent(mensaje)}`;
}

/**
 * Enlace de WhatsApp para preguntar por un artículo específico.
 * @param {{ nombre: string, precio: number, talla?: string }} item
 */
export function buildProductWhatsAppUrl({ nombre, precio, talla }) {
  const tallaPart = talla ? ` (Talla ${talla})` : '';
  const msg = `Hola ${BRAND.handle} 🖤 me interesa: *${nombre}*${tallaPart} — ${formatPrecio(precio)}. ¿Está disponible?`;
  return `${BRAND.whatsappUrl}?text=${encodeURIComponent(msg)}`;
}

