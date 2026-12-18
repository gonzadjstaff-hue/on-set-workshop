import { z } from 'zod';
import { emailField, nameField, phoneField } from '../leads/leads.schema.js';

export const createRegistrationSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  email: emailField,
  phone: phoneField,
  age: z.number().int().min(10).max(99),
  city: z.string().trim().min(1).max(80),
  experience: z.string().trim().min(1).max(400),
  camera: z.string().trim().min(1).max(120),
  dietary: z.string().trim().max(200).default(''),
  acceptTerms: z.literal(true, { error: 'Tenés que aceptar los términos.' }),
  acceptMarketing: z.boolean().default(false),
  method: z.enum(['mercadopago', 'transfer']),
});

export type CreateRegistrationInput = z.infer<typeof createRegistrationSchema>;
