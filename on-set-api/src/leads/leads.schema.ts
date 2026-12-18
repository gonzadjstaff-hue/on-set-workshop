import { z } from 'zod';

export const nameField = z.string().trim().min(1).max(60);
export const emailField = z.string().trim().toLowerCase().pipe(z.email().max(120));
export const phoneField = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s()-]{6,19}$/, 'Teléfono inválido');

export const createLeadSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  email: emailField,
  phone: phoneField,
  acceptMarketing: z.boolean().default(false),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
