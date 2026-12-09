export type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "h-4 w-full" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-sm bg-fill-subtle ${className}`}
    />
  );
}
