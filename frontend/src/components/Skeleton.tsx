import { FC } from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: FC<SkeletonProps> = ({ className }) => {
  return (
    <div 
      className={`animate-pulse rounded-md bg-slate-800/50 ${className}`}
    />
  );
};

export const ProjectSkeleton = () => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 space-y-4">
    <div className="flex justify-between items-center">
      <Skeleton className="h-12 w-12 rounded-xl" />
      <Skeleton className="h-5 w-24 rounded-full" />
    </div>
    <Skeleton className="h-7 w-3/4" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-2/3" />
    <div className="pt-4 border-t border-slate-800/50">
      <Skeleton className="h-4 w-24" />
    </div>
  </div>
);

export const TaskSkeleton = () => (
  <div className="flex gap-6 rounded-3xl border border-slate-900 bg-slate-900/20 p-6">
    <Skeleton className="h-6 w-6 rounded-full shrink-0" />
    <div className="flex-grow space-y-3">
      <div className="flex gap-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  </div>
);
