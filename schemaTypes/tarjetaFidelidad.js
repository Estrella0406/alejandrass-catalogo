import { defineField, defineType } from 'sanity';

export const tarjetaFidelidad = defineType({
  name: 'tarjetaFidelidad',
  title: 'Tarjeta de Fidelidad',
  type: 'document',
  fields: [
    defineField({
      name: 'codigo',
      title: 'Código Único',
      type: 'string',
      description: 'Ej: ALE-849 (en mayúsculas, único por clienta).',
      validation: (Rule) =>
        Rule.required()
          .min(3)
          .max(24)
          .regex(/^[A-Z0-9-]+$/, {
            name: 'mayúsculas, números y guiones',
          })
          .error('Usa solo MAYÚSCULAS, números y guiones (ej: ALE-849).')
          .custom(async (value, context) => {
            if (!value) return true;
            const { document, getClient } = context;
            const client = getClient({ apiVersion: '2025-01-01' });
            const rawId = (document?._id || '').replace(/^drafts\./, '');
            const normalized = value.trim().toUpperCase();
            const existing = await client.fetch(
              `count(*[_type == "tarjetaFidelidad" && upper(codigo) == $codigo && !(_id in [$draft, $published])])`,
              {
                codigo: normalized,
                draft: `drafts.${rawId}`,
                published: rawId,
              }
            );
            return existing === 0
              ? true
              : 'Ya existe otra tarjeta registrada con ese código único.';
          }),
    }),
    defineField({
      name: 'cliente',
      title: 'Nombre de la clienta',
      type: 'string',
      description: 'Nombre completo o apodo con el que se identifica la clienta.',
      validation: (Rule) =>
        Rule.required()
          .min(2)
          .max(60)
          .error('El nombre de la clienta es obligatorio.'),
    }),
    defineField({
      name: 'sellos',
      title: 'Cantidad de sellos (1 a 10)',
      type: 'number',
      description: 'Cantidad actual de sellos acumulados (de 0 a 10).',
      initialValue: 1,
      validation: (Rule) =>
        Rule.required()
          .integer()
          .min(0)
          .max(10)
          .error('Ingresa un número entero entre 0 y 10.'),
    }),
    defineField({
      name: 'premio5Canjeado',
      title: 'Descuento 20% (Casilla 5) ya canjeado',
      type: 'boolean',
      description: 'Actívalo una vez la clienta utilice su 20% de descuento.',
      initialValue: false,
    }),
    defineField({
      name: 'premio10Canjeado',
      title: 'Descuento 30% (Casilla 10) ya canjeado',
      type: 'boolean',
      description: 'Actívalo una vez la clienta utilice su 30% de descuento.',
      initialValue: false,
    }),
    defineField({
      name: 'notas',
      title: 'Historial de compras',
      type: 'text',
      rows: 4,
      description: 'Uso interno únicamente (nunca se muestra a la clienta).',
    }),
  ],
  orderings: [
    {
      title: 'Más sellos primero',
      name: 'sellosDesc',
      by: [
        { field: 'sellos', direction: 'desc' },
        { field: 'cliente', direction: 'asc' },
      ],
    },
    {
      title: 'Código A → Z',
      name: 'codigoAsc',
      by: [{ field: 'codigo', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      codigo: 'codigo',
      cliente: 'cliente',
      sellos: 'sellos',
      p5: 'premio5Canjeado',
      p10: 'premio10Canjeado',
    },
    prepare({ codigo, cliente, sellos, p5, p10 }) {
      const count = typeof sellos === 'number' ? sellos : 0;
      const flags = [];
      if (p5) flags.push('20% canjeado');
      if (p10) flags.push('30% canjeado');
      const suffix = flags.length ? ` · ${flags.join(' · ')}` : '';
      return {
        title: `${codigo || 'SIN CÓDIGO'} — ${cliente || 'Sin nombre'}`,
        subtitle: `${count}/10 sellos${suffix}`,
      };
    },
  },
});

