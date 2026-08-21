import { Request, Response, NextFunction } from 'express';
import { registerSchema, loginSchema } from './auth.schemas';
import * as authService from './auth.service';
import { AppError } from '../../lib/AppError';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest('Validation failed', parsed.error.flatten().fieldErrors);
    }
    const result = await authService.register(parsed.data);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest('Validation failed', parsed.error.flatten().fieldErrors);
    }
    const result = await authService.login(parsed.data);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}
