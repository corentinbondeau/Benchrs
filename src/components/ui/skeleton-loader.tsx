interface SkeletonLoaderProps {
  count?: number;
  height?: "sm" | "md" | "lg";
  className?: string;
}

const heightMap = {
  sm: "h-8",
  md: "h-12",
  lg: "h-16",
};

export function SkeletonLoader({
  count = 3,
  height = "md",
  className,
}: SkeletonLoaderProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`${heightMap[height]} bg-muted rounded-lg animate-pulse`}
        />
      ))}
    </div>
  );
}

export function SkeletonGrid({
  count = 6,
  columns = 3,
  className,
}: {
  count?: number;
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const colMap = {
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
  };

  return (
    <div className={`grid ${colMap[columns]} gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-32 bg-muted rounded-lg animate-pulse" />
      ))}
    </div>
  );
}
