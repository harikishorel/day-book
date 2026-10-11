/** Instant skeleton for every protected route, so a navigation paints immediately while data streams in. */
export default function ProtectedLoading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <div className="h-36 animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
      <div className="h-[28rem] animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
    </div>
  );
}
