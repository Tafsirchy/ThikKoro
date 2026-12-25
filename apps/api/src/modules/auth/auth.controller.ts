import type { Request, Response } from 'express';
import { sendOk } from '../../shared/http.js';
import { authService } from './auth.service.js';

export const authController = {
  async requestOtp(req: Request, res: Response) {
    const result = await authService.requestOtp(req.body.phone);
    sendOk(res, result);
  },

  async verifyOtp(req: Request, res: Response) {
    const result = await authService.verifyOtp(req.body);
    sendOk(res, result);
  },

  async demoLogin(req: Request, res: Response) {
    const result = await authService.demoLogin(req.body.role, req.body.userId);
    sendOk(res, result);
  },

  async me(req: Request, res: Response) {
    const result = await authService.getMe(req.user!.userId);
    sendOk(res, result);
  },
};
