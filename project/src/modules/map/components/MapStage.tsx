import { type ReactNode, useRef } from 'react';

import { ScreenTitle } from '../../../libs/kit/ScreenTitle';
import { useMeasuredCover } from '../hooks/useMeasuredCover';
import './map.css';

export interface MapStageProps {
  title: string;
  // The player is looking for something by name, so the lists rise to show what was found.
  isSearching: boolean;
  // The search, the layers and the notes, which float over the map.
  controls: ReactNode;
  // The round buttons under them, down the edge of the map.
  tools: ReactNode;
  // The map and the sheet of its lists.
  children: ReactNode;
}

// The map with its controls over it. Without the map's tiles the same controls stand above the scheme.
export function MapStage({ title, isSearching, controls, tools, children }: MapStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  useMeasuredCover(stageRef, controlsRef);
  return (
    <div className="app-layout-stage map-stage" ref={stageRef} data-searching={isSearching ? '' : undefined}>
      <div className="map-top" ref={controlsRef}>
        <div className="map-title">
          <ScreenTitle text={title} />
        </div>
        {controls}
        <div className="map-tools">{tools}</div>
      </div>
      {children}
    </div>
  );
}
