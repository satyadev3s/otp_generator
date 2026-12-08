import { z } from 'zod';

const clientEnvSchema = z.object({
  VITE_API_URL: z.string().min(1).default('http://localhost:5000/api/v1'),
});

const parsed = clientEnvSchema.safeParse({
  VITE_API_URL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
});

if (!parsed.success) {
  console.error('Invalid client environment configuration:', parsed.error.flatten().fieldErrors);
}

export const clientEnv = parsed.success
  ? parsed.data
  : { VITE_API_URL: 'http://localhost:5000/api/v1' };
