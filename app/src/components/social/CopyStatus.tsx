/** What a copy button did. A copy that worked is stamped, the brand's mark for copy; screen readers hear the words. */
export function CopyStatus({ status, copies }: { status: string; copies: number }) {
  return (
    <p className="copy-status small" aria-live="polite">
      {copies > 0 ? (
        <>
          <span key={copies} className="stamp hit" aria-hidden="true">
            Copied
          </span>
          <span className="sr-only">{status}</span>
        </>
      ) : (
        status
      )}
    </p>
  );
}
