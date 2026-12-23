import { z } from 'zod';

import { isIsoDate } from './tripDates';

/** Error messages are translation keys, so each form shows them in the chosen language. */
export const accountSchema = z.object({
  name: z.string().trim().max(80),
  email: z.string().trim().pipe(z.email('form.email')),
  password: z.string().min(6, 'form.password'),
});

/** An empty field is an error, although `Number('')` is 0. */
const whole = (min: number, max: number, message: string) =>
  z.string().trim().min(1, message).transform(Number).pipe(z.number(message).int(message).min(min, message).max(max, message));

export const draftSchema = z.object({
  startDate: z.string().refine(isIsoDate, 'form.date'),
  budget: whole(0, 1e12, 'form.amount'),
  partySize: whole(1, 100, 'form.positive'),
  days: whole(1, 14, 'form.days'),
});
