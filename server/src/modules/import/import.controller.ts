import { Request, Response } from 'express';
import { AppError } from '../../lib/AppError';
import { parseCsv, commitImport } from './import.service';

export async function importCsvHandler(req: Request, res: Response) {
  if (!req.file) {
    throw AppError.badRequest('No file uploaded');
  }

  const csvContent = req.file.buffer.toString('utf-8');
  const { rows, errors } = parseCsv(csvContent);

  if (rows.length === 0 && errors.length > 0) {
    // If absolutely zero rows parsed but we have errors, throw bad request
    throw AppError.badRequest('Failed to parse CSV. No valid rows found.', errors);
  }

  const { imported, skipped } = await commitImport(req.userId, rows);

  res.json({
    data: {
      imported,
      skipped,
      errors,
    },
  });
}
