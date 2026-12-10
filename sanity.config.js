import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes';

const metaEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
const procEnv = typeof process !== 'undefined' ? process.env : undefined;

const projectId =
  metaEnv?.PUBLIC_SANITY_PROJECT_ID ||
  procEnv?.SANITY_STUDIO_PROJECT_ID ||
  procEnv?.PUBLIC_SANITY_PROJECT_ID ||
  'tu_project_id_aqui';

const dataset =
  metaEnv?.PUBLIC_SANITY_DATASET ||
  procEnv?.SANITY_STUDIO_DATASET ||
  procEnv?.PUBLIC_SANITY_DATASET ||
  'production';

export default defineConfig({
  name: 'alejandrass-studio',
  title: "ALEJANDRA'S · Panel Admin",
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("ALEJANDRA'S FASHION STORE")
          .items([
            S.listItem()
              .title('Todos los Productos')
              .child(
                S.documentTypeList('producto')
                  .title('Productos')
                  .defaultOrdering([
                    { field: 'orden', direction: 'asc' },
                    { field: '_createdAt', direction: 'desc' },
                  ])
              ),
            S.listItem()
              .title('Lo Nuevo')
              .child(
                S.documentList()
                  .title('Productos Nuevos')
                  .filter('_type == "producto" && nuevo == true')
              ),
            S.listItem()
              .title('Agotados')
              .child(
                S.documentList()
                  .title('Productos Agotados')
                  .filter('_type == "producto" && agotado == true')
              ),
            S.divider(),
            S.listItem()
              .title('Categorías / Colecciones')
              .child(
                S.documentTypeList('categoria')
                  .title('Colecciones')
                  .defaultOrdering([
                    { field: 'orden', direction: 'asc' },
                    { field: 'nombre', direction: 'asc' },
                  ])
              ),
            S.divider(),
            S.listItem()
              .title('Reseñas de Clientes')
              .child(
                S.documentTypeList('resena')
                  .title('Reseñas')
                  .defaultOrdering([
                    { field: 'fecha', direction: 'desc' },
                    { field: '_createdAt', direction: 'desc' },
                  ])
              ),
            S.listItem()
              .title('Tarjetas de Fidelidad')
              .child(
                S.documentTypeList('tarjetaFidelidad')
                  .title('Tarjetas de Fidelidad')
                  .defaultOrdering([
                    { field: 'sellos', direction: 'desc' },
                    { field: 'cliente', direction: 'asc' },
                  ])
              ),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
  },
});

