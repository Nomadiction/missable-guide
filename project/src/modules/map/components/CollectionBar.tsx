import type { Collectible } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { IconButton } from '../../../libs/kit/IconButton';

export interface CollectionBarProps {
  collection: Collectible;
  // Fewer than two points on the map make no route to offer.
  hasRoute: boolean;
  isRouteOn: boolean;
  onRouteChange: (isOn: boolean) => void;
  onClose: () => void;
}

// One line over the map: whose points are shown, a route through them, and the way back to all points.
export function CollectionBar({ collection, hasRoute, isRouteOn, onRouteChange, onClose }: CollectionBarProps) {
  const strings = useStrings();
  return (
    <div className="map-collection-bar" role="group" aria-label={strings.mapCollectionFilter(collection.title)}>
      <span className="map-collection-title">{collection.title}</span>
      {hasRoute && (
        <button
          className="map-route-toggle"
          type="button"
          aria-pressed={isRouteOn}
          onClick={() => onRouteChange(!isRouteOn)}
        >
          {strings.mapRoute}
        </button>
      )}
      <IconButton label={strings.mapShowAllPoints} icon="close" onClick={onClose} />
    </div>
  );
}
