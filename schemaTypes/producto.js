import { defineField, defineType } from 'sanity';

export const producto = defineType({
  name: 'producto',
  title: 'Producto',
  type: 'document',
  fields: [
    defineField({
      name: 'nombre',
      title: 'Nombre del producto',
      type: 'string',
      description: 'Ejemplo: Top vintage de encaje, Choker de púas',
      validation: (Rule) =>
        Rule.required()
          .min(2)
          .max(80)
          .error('El nombre del producto es obligatorio.'),
    }),
    defineField({
      name: 'precio',
      title: 'Precio ($)',
      type: 'number',
      description: 'Precio en dólares. Ejemplo: 14.5 o 6',
      validation: (Rule) =>
        Rule.required()
          .positive()
          .precision(2)
          .error('Ingresa un precio válido mayor a 0.'),
    }),
    defineField({
      name: 'categoria',
      title: 'Categoría / Colección',
      type: 'reference',
      to: [{ type: 'categoria' }],
      description:
        'Elige una colección existente o pulsa "+ Create..." para crear una nueva categoría al instante.',
      validation: (Rule) =>
        Rule.required().error('Selecciona una categoría para este producto.'),
    }),
    defineField({
      name: 'imagenes',
      title: 'Fotos del producto (máximo 5)',
      type: 'array',
      description:
        'La primera foto será la portada en el catálogo. Puedes subir hasta 5 fotos con recorte inteligente.',
      validation: (Rule) =>
        Rule.required()
          .min(1)
          .max(5)
          .error('Sube al menos 1 foto y máximo 5 fotos por producto.'),
      of: [
        {
          type: 'image',
          options: { hotspot: true },
        },
      ],
    }),
    defineField({
      name: 'tieneTallas',
      title: '¿Este producto maneja tallas?',
      type: 'boolean',
      description:
        'Actívalo para ropa o piezas con talla (S, M, L...). Déjalo apagado para accesorios sin talla (chokers, aretes, collares).',
      initialValue: false,
    }),
    defineField({
      name: 'tallas',
      title: 'Tallas disponibles (selector en el detalle)',
      type: 'array',
      description: 'Escribe cada talla y presiona Enter (ej: S, M, L o Única).',
      of: [{ type: 'string' }],
      options: {
        layout: 'tags',
      },
      hidden: ({ document }) => !document?.tieneTallas,
    }),
    defineField({
      name: 'etiquetaTalla',
      title: 'Etiqueta circular de talla en la foto (ej. S/M)',
      type: 'string',
      description: 'Texto corto que se muestra en el círculo negro sobre la foto.',
      validation: (Rule) =>
        Rule.max(8).error('Máximo 8 caracteres (ej. M, S/M, XS/S/M, Única).'),
      hidden: ({ document }) => !document?.tieneTallas,
    }),
    defineField({
      name: 'descripcion',
      title: 'Descripción corta',
      type: 'text',
      rows: 2,
      description: 'Ejemplo: Tela suave con detalles de encaje.',
      validation: (Rule) => Rule.max(220),
    }),
    defineField({
      name: 'nuevo',
      title: '¿Marcar como "LO NUEVO"?',
      type: 'boolean',
      description:
        'Aparecerá en el carrusel "LO NUEVO" de la portada y con etiqueta rosa NUEVO.',
      initialValue: false,
    }),
    defineField({
      name: 'agotado',
      title: '¿Producto agotado?',
      type: 'boolean',
      description:
        'Si está activo, muestra etiqueta AGOTADO y deshabilita el botón de agregar a la bolsa.',
      initialValue: false,
    }),
    defineField({
      name: 'orden',
      title: 'Orden de aparición (Opcional)',
      type: 'number',
      description: 'Número más bajo aparece primero dentro de su categoría.',
      validation: (Rule) => Rule.integer().min(1),
    }),
  ],
  orderings: [
    {
      title: 'Orden (1 → N)',
      name: 'ordenAsc',
      by: [
        { field: 'orden', direction: 'asc' },
        { field: '_createdAt', direction: 'desc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'nombre',
      precio: 'precio',
      categoria: 'categoria.nombre',
      nuevo: 'nuevo',
      agotado: 'agotado',
      media: 'imagenes.0',
    },
    prepare({ title, precio, categoria, nuevo, agotado, media }) {
      const precioFmt =
        typeof precio === 'number'
          ? `${Number.isInteger(precio) ? precio : precio.toFixed(2).replace('.', ',')}$`
          : 'Sin precio';
      const tags = [
        categoria || 'Sin categoría',
        nuevo ? 'NUEVO' : null,
        agotado ? 'AGOTADO' : null,
      ]
        .filter(Boolean)
        .join(' · ');
      return {
        title: title || 'Producto sin nombre',
        subtitle: `${precioFmt} · ${tags}`,
        media,
      };
    },
  },
});
