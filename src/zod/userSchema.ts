import { z } from 'zod';

/**
 * Zod schema for validating user data
 */
export const userSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required'),
  picture: z.string().url('Invalid picture URL'),
});

/**
 * Zod schema for validating user update data
 */
export const userUpdateSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  name: z.string().min(1, 'Name cannot be empty').optional(),
  picture: z.string().url('Invalid picture URL').optional(),
});
