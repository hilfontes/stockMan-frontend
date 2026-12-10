import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="A carregar">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-28" />
      <Skeleton className="h-36" />
      <Skeleton className="h-96" />
    </div>
  );
}
