import { z } from 'zod';

const emailField = z.string().trim().email('Enter a valid email address.').max(255, 'Email address is too long.');
const passwordField = z.string().min(8, 'Password must be at least 8 characters.').max(255, 'Password must be 255 characters or fewer.');

export const loginSchema = z.object({
  email: emailField,
  password: passwordField,
});

export const registerSchema = z.object({
  username: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100, 'Name must be 100 characters or fewer.'),
  email: emailField,
  password: passwordField,
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z.object({
  newPassword: passwordField,
  confirmPassword: z.string(),
}).refine((values) => values.newPassword === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

export const changePasswordSchema = z.object({
  currentPassword: passwordField,
  newPassword: passwordField,
  confirmPassword: z.string(),
}).refine((values) => values.newPassword === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});
