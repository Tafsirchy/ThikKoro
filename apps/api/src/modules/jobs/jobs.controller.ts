import type { Request, Response } from 'express';
import { getParam, parsePagination, sendCreated, sendOk } from '../../shared/http.js';
import { jobsService } from './jobs.service.js';

export const jobsController = {
  async create(req: Request, res: Response) {
    const files = req.files as { photos?: Express.Multer.File[]; voiceNote?: Express.Multer.File[] } | undefined;
    const job = await jobsService.createJob(req.user!, req.body, files);
    sendCreated(res, job);
  },

  async list(req: Request, res: Response) {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const result = await jobsService.listJobs(
      {
        area: req.query.area as string | undefined,
        category: req.query.category as string | undefined,
        status: req.query.status as 'OPEN' | 'ASSIGNED' | 'COMPLETED' | 'CANCELLED' | undefined,
        mine: req.query.mine as string | undefined,
        unlockedOnly: req.query.unlockedOnly as string | undefined,
        page,
        limit,
      },
      req.user,
    );
    sendOk(res, result.items, { total: result.total, page: result.page, limit: result.limit });
  },

  async getById(req: Request, res: Response) {
    const job = await jobsService.getJobById(getParam(req.params.id), req.user);
    sendOk(res, job);
  },

  async unlock(req: Request, res: Response) {
    const result = await jobsService.unlockJob(getParam(req.params.id), req.user!);
    sendOk(res, result);
  },

  async updateStatus(req: Request, res: Response) {
    const job = await jobsService.updateJobStatus(getParam(req.params.id), req.user!, req.body);
    sendOk(res, job);
  },
};
