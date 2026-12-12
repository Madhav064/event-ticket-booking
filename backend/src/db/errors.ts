const UNIQUE_VIOLATION = '23505';

/** True when a write failed because it broke the named unique index. */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  // Drizzle wraps the driver's error, so the PostgreSQL details sit on `cause`.
  const cause = error instanceof Error && error.cause ? error.cause : error;
  const details = cause as { code?: string; constraint?: string } | null;
  return details?.code === UNIQUE_VIOLATION && details.constraint === constraint;
}
