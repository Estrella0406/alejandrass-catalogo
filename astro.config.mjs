// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import sanity from '@sanity/astro';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');

const sanityProjectId = env.PUBLIC_SANITY_PROJECT_ID?.trim();
const sanityDataset = env.PUBLIC_SANITY_DATASET?.trim() || 'production';

// Activa Sanity CMS + Sanity Studio en `/admin` automáticamente cuando exista
// PUBLIC_SANITY_PROJECT_ID en `.env` (o en Vercel).
const hasSanityConfig = Boolean(
  sanityProjectId &&
    sanityProjectId !== 'tu_project_id_aqui' &&
    /^[a-z0-9-]+$/.test(sanityProjectId)
);

const integrations = [];

if (hasSanityConfig) {
  integrations.push(
    sanity({
      projectId: sanityProjectId,
      dataset: sanityDataset,
      useCdn: false,
      apiVersion: env.PUBLIC_SANITY_API_VERSION?.trim() || '2025-01-01',
      studioBasePath: '/admin',
    })
  );
}

integrations.push(react());

export default defineConfig({
  output: 'static',
  adapter: vercel(),
  security: {
    checkOrigin: false,
  },
  integrations,
  vite: {
    plugins: [tailwindcss()],
  },
  image: {
    domains: ['cdn.sanity.io'],
  },
});

