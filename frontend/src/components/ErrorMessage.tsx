/** Announces a failed action. Renders nothing when there is no error. */
export function ErrorMessage({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="rounded-md border-2 border-alert bg-white px-3 py-2 font-bold text-alert"
    >
      {error.message}
    </p>
  );
}
