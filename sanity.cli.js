import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId:
      process.env.SANITY_STUDIO_PROJECT_ID ||
      process.env.PUBLIC_SANITY_PROJECT_ID ||
      'tu_project_id_aqui',
    dataset:
      process.env.SANITY_STUDIO_DATASET ||
      process.env.PUBLIC_SANITY_DATASET ||
      'production',
  },
  autoUpdates: true,
});

