import { Request, Response, NextFunction } from 'express';
import {
  createProblemSchema,
  updateProblemSchema,
  listProblemsSchema,
} from './problems.schemas';
import * as problemsService from './problems.service';
import { AppError } from '../../lib/AppError';

export async function createProblemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = createProblemSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest('Validation failed', parsed.error.flatten().fieldErrors);
    }
    const problem = await problemsService.createProblem(req.userId, parsed.data);
    res.status(201).json({ data: problem });
  } catch (err) {
    next(err);
  }
}

export async function listProblemsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = listProblemsSchema.safeParse(req.query);
    if (!parsed.success) {
      throw AppError.badRequest('Invalid query parameters', parsed.error.flatten().fieldErrors);
    }
    const result = await problemsService.listProblems(req.userId, parsed.data);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getProblemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const problem = await problemsService.getProblemById(req.userId, req.params['id'] as string);
    res.status(200).json({ data: problem });
  } catch (err) {
    next(err);
  }
}

export async function updateProblemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = updateProblemSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest('Validation failed', parsed.error.flatten().fieldErrors);
    }
    const problem = await problemsService.updateProblem(req.userId, req.params['id'] as string, parsed.data);
    res.status(200).json({ data: problem });
  } catch (err) {
    next(err);
  }
}

export async function deleteProblemHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await problemsService.deleteProblem(req.userId, req.params['id'] as string);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
