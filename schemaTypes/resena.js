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
      description: 'Ej: Me encantó todo (máximo 25 caracteres).',
      validation: (Rule) =>
        Rule.required()
          .min(2)
          .max(25)
          .error('El título es obligatorio (entre 2 y 25 caracteres).'),
    }),
    defineField({
      name: 'comentario',
      title: 'Comentario',
      type: 'text',
      rows: 3,
      description: 'Frase breve del cliente sobre su pedido (máximo 60 caracteres).',
      validation: (Rule) =>
        Rule.required()
          .min(3)
          .max(60)
          .error('El comentario es obligatorio (entre 3 y 60 caracteres).'),
    }),
    defineField({
      name: 'calificacion',
      title: 'Calificación (1 a 5 corazones)',
      type: 'number',
      initialValue: 5,
      validation: (Rule) =>
        Rule.required()
          .integer()
          .min(1)
          .max(5)
          .error('La calificación debe ser un número entero entre 1 y 5.'),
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
      calificacion: 'calificacion',
      aprobada: 'aprobada',
      media: 'imagen',
    },
    prepare({ title, calificacion, aprobada, media }) {
      const hearts = '♥'.repeat(Math.min(5, Math.max(1, Number(calificacion) || 5)));
      const estado = aprobada === false ? 'Oculta' : 'Visible';
      return {
        title: title || 'Reseña sin título',
        subtitle: `${hearts} · ${estado}`,
        media,
      };
    },
  },
});

