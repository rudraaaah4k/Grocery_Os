import React from 'react';

interface SkeletonProps {
  className?: string;
  count?: number;
}

export function Skeleton({ className = '', count = 1 }: SkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`skeleton ${className}`} />
      ))}
    </>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden">
      <Skeleton className="h-48 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-3/4" />
        <div className="flex justify-between items-center">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-9 w-9 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden p-6 text-center">
      <Skeleton className="h-16 w-16 rounded-2xl mx-auto" />
      <Skeleton className="h-5 w-24 mx-auto mt-3" />
      <Skeleton className="h-3 w-16 mx-auto mt-2" />
    </div>
  );
}

export function DashboardStatSkeleton() {
  return (
    <div className="rounded-2xl bg-surface border border-border p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-8 w-16" />
        </div>
        <Skeleton className="h-12 w-12 rounded-2xl" />
      </div>
    </div>
  );
}

export default Skeleton;
