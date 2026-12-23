import type { FieldValues, Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';

/** Connects a Zod schema to React Hook Form. Zod is downloaded on the first validation, not with the page. */
export function schemaResolver<Input extends FieldValues, Output>(load: () => Promise<ZodType<Output>>): Resolver<Input, unknown, Output> {
  return async (values) => {
    const parsed = (await load()).safeParse(values);
    if (parsed.success) return { values: parsed.data as never, errors: {} };
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= { type: issue.code ?? 'invalid', message: issue.message };
    return { values: {}, errors: errors as never };
  };
}
