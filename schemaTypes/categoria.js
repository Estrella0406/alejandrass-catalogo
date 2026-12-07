import { defineField, defineType } from 'sanity';

export const categoria = defineType({
  name: 'categoria',
  title: 'Categoría',
  type: 'document',
  fields: [
    defineField({
      name: 'nombre',
      title: 'Nombre de la colección / categoría',
      type: 'string',
      description: 'Ejemplo: Ropa, Correas, Collares, Chokers, Vivienne Westwood, Nana Collection',
      validation: (Rule) =>
        Rule.required()
          .min(2)
          .max(45)
          .error('El nombre de la categoría es obligatorio.'),
    }),
    defineField({
      name: 'orden',
      title: 'Orden de aparición (Opcional)',
      type: 'number',
      description: 'Número más bajo aparece primero en Colecciones y filtros.',
      validation: (Rule) => Rule.integer().min(1),
    }),
  ],
  orderings: [
    {
      title: 'Orden (1 → N)',
      name: 'ordenAsc',
      by: [
        { field: 'orden', direction: 'asc' },
        { field: 'nombre', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: { title: 'nombre', orden: 'orden' },
    prepare({ title, orden }) {
      return {
        title: title || 'Sin nombre',
        subtitle: orden ? `Orden #${orden}` : 'Orden alfabético',
      };
    },
  },
});

