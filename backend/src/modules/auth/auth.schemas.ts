import { z } from 'zod';
import { text } from '../../shared/validation.js';

// bcrypt silently ignores everything after 72 bytes, so longer input is refused.
const MAX_PASSWORD_BYTES = 72;

const email = z
  .string('Email is required')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: text('Name', 'Name is required')
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email,
  password: z
    .string('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .refine(
      (value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES,
      `Password must be at most ${MAX_PASSWORD_BYTES} bytes`,
    ),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string('Password is required').min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;
