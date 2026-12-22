import { z } from 'zod';
import { emailField, phoneField } from '../leads/leads.schema.js';

export const createWithdrawalSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[\p{L}][\p{L}\s.'-]*$/u, 'Nombre inválido'),
  email: emailField,
  phone: phoneField,
});

export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
