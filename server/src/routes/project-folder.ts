/* A project's folder: bring a missing one back from its saved git origin, or rename it. */
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { parse } from '../errors.ts';
import type { ProjectFolders } from '../project-folder/project-folder.ts';
import { IdParams } from './schemas.ts';

const RenameBody = z.strictObject({ folder: z.string().trim().min(1).max(500) });

export const projectFolderRoutes =
  ({ folders }: { folders: ProjectFolders }): FastifyPluginAsync =>
  async (app) => {
    app.post('/projects/:id/folder/restore', async (req) =>
      folders.restore(parse(IdParams, req.params).id),
    );
    app.post('/projects/:id/folder/rename', async (req) =>
      folders.rename(parse(IdParams, req.params).id, parse(RenameBody, req.body).folder),
    );
  };
