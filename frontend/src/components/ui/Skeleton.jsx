export function Skeleton({ className = "h-4 w-full" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-muted/80 ${className}`}
    />
  );
}

export default Skeleton;
