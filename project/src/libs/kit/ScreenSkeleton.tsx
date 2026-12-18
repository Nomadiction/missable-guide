import type { SkeletonProps } from './Skeleton';
import { Skeleton } from './Skeleton';

// The wait of a whole screen: the layout hides its footer under this one, so the data does not push the footer down.
export function ScreenSkeleton(props: SkeletonProps) {
  return (
    <div className="kit-screen-skeleton">
      <Skeleton {...props} />
    </div>
  );
}
