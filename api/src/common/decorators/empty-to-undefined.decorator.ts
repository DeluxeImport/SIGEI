import { Transform } from 'class-transformer';

/**
 * Convierte strings vacíos ('') en `undefined` antes de validar, para que
 * `@IsOptional()` los trate como ausentes. Evita el 400 cuando un filtro de
 * query sin valor (p. ej. `estado=''`) choca contra `@IsEnum`.
 */
export const EmptyToUndefined = (): PropertyDecorator =>
  Transform(({ value }) => (value === '' ? undefined : value));
