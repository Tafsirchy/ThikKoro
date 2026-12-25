import type { Request, Response } from 'express';
import { getParam, sendCreated, sendOk } from '../../shared/http.js';
import { techniciansService } from './technicians.service.js';

export const techniciansController = {
  async list(req: Request, res: Response) {
    const items = await techniciansService.listPublic({
      area: req.query.area as string | undefined,
      category: req.query.category as string | undefined,
    });
    sendOk(res, items);
  },

  async detail(req: Request, res: Response) {
    const item = await techniciansService.getDetail(getParam(req.params.id));
    sendOk(res, item);
  },

  async myServices(req: Request, res: Response) {
    const items = await techniciansService.getMyServices(req.user!);
    sendOk(res, items);
  },

  async createService(req: Request, res: Response) {
    const item = await techniciansService.createService(req.user!, req.body);
    sendCreated(res, item);
  },

  async updateService(req: Request, res: Response) {
    const item = await techniciansService.updateService(req.user!, getParam(req.params.serviceId), req.body);
    sendOk(res, item);
  },

  async deleteService(req: Request, res: Response) {
    await techniciansService.deleteService(req.user!, getParam(req.params.serviceId));
    sendOk(res, { deleted: true });
  },

  async submitVerification(req: Request, res: Response) {
    const files = req.files as
      | { nidFront?: Express.Multer.File[]; nidBack?: Express.Multer.File[]; selfie?: Express.Multer.File[] }
      | undefined;
    const profile = await techniciansService.submitVerification(req.user!, req.body, files);
    sendOk(res, profile);
  },
};
