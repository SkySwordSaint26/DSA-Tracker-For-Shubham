import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { eq, sql } from 'drizzle-orm';
import { db } from '../../db';
import { users } from '../../db/schema';
import { AppError } from '../../lib/AppError';
import type { RegisterDto, LoginDto } from './auth.schemas';

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw AppError.internal('JWT_SECRET not configured');
  return secret;
}

function signToken(userId: string): { token: string; expiresAt: string } {
  const secret = getSecret();
  const token = jwt.sign({ userId }, secret, { expiresIn: JWT_EXPIRY_SECONDS });
  const expiresAt = new Date(Date.now() + JWT_EXPIRY_SECONDS * 1000).toISOString();
  return { token, expiresAt };
}

export async function register(dto: RegisterDto): Promise<{ token: string; expiresAt: string }> {
  // Single-user lock: reject if any user already exists
  const countResult = await db.execute(sql`SELECT COUNT(*)::int AS count FROM users`);
  const count = (countResult.rows[0] as { count: number }).count;
  if (count > 0) {
    throw AppError.conflict('Registration is closed — a user account already exists');
  }

  const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

  const [user] = await db
    .insert(users)
    .values({ email: dto.email, passwordHash })
    .returning({ id: users.id });

  return signToken(user.id);
}

export async function login(dto: LoginDto): Promise<{ token: string; expiresAt: string }> {
  const [user] = await db.select().from(users).where(eq(users.email, dto.email)).limit(1);

  if (!user) {
    // Constant-time to prevent timing attacks: still hash even if no user found
    await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    throw AppError.unauthorized('Invalid email or password');
  }

  const match = await bcrypt.compare(dto.password, user.passwordHash);
  if (!match) {
    throw AppError.unauthorized('Invalid email or password');
  }

  return signToken(user.id);
}
