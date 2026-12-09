import { defineField, defineType } from 'sanity';

export const resena = defineType({
  name: 'resena',
  title: 'Reseña de Cliente',
  type: 'document',
  fields: [
    defineField({
      name: 'autor',
      title: 'Nombre o seudónimo',
      type: 'string',
      description: 'Opcional. Si queda vacío se mostrará como "Anónimo".',
      validation: (Rule) =>
        Rule.max(40).warning('Procura mantenerlo por debajo de 40 caracteres.'),
    }),
    defineField({
      name: 'titulo',
      title: 'Título corto',
      type: 'string',
      description: 'Ej: Me encantó todo (máximo 40 caracteres).',
      validation: (Rule) =>
        Rule.required()
          .min(2)
          .max(40)
          .error('El título es obligatorio (entre 2 y 40 caracteres).'),
    }),
    defineField({
      name: 'comentario',
      title: 'Comentario',
      type: 'text',
      rows: 4,
      description: 'Opinión del cliente sobre su pedido (máximo 250 caracteres).',
      validation: (Rule) =>
        Rule.required()
          .min(5)
          .max(250)
          .error('El comentario es obligatorio (entre 5 y 250 caracteres).'),
    }),
    defineField({
      name: 'imagen',
      title: 'Foto del pedido (opcional)',
      type: 'image',
      description: 'Opcional. Foto de la prenda o accesorio recibido.',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'aprobada',
      title: 'Visible en la tienda',
      type: 'boolean',
      description: 'Desactívalo si deseas ocultar esta reseña del sitio público.',
      initialValue: true,
    }),
    defineField({
      name: 'fecha',
      title: 'Fecha',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
    }),
  ],
  orderings: [
    {
      title: 'Más recientes primero',
      name: 'fechaDesc',
      by: [
        { field: 'fecha', direction: 'desc' },
        { field: '_createdAt', direction: 'desc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'titulo',
      autor: 'autor',
      aprobada: 'aprobada',
      media: 'imagen',
    },
    prepare({ title, autor, aprobada, media }) {
      const firmante = autor && autor.trim() ? autor.trim() : 'Anónimo';
      const estado = aprobada === false ? 'Oculta' : 'Visible';
      return {
        title: title || 'Reseña sin título',
        subtitle: `${firmante} · ${estado}`,
        media,
      };
    },
  },
});

