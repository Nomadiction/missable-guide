import type { ReactElement } from 'react';
import type { RouteObject } from 'react-router';

import { AppLayout } from '../layouts/AppLayout';
import { ROUTES } from '../libs/routing/constants/routes';
import { AboutScreen } from '../screens/AboutScreen';
import { ChapterScreen } from '../screens/ChapterScreen';
import { CheatsScreen } from '../screens/CheatsScreen';
import { ControlsScreen } from '../screens/ControlsScreen';
import { EndingsScreen } from '../screens/EndingsScreen';
import { GameSettingsScreen } from '../screens/GameSettingsScreen';
import { GroupScreen } from '../screens/GroupScreen';
import { GuideScreen } from '../screens/GuideScreen';
import { KitScreen } from '../screens/KitScreen';
import { MapScreen } from '../screens/MapScreen';
import { MissionScreen } from '../screens/MissionScreen';
import { NotFoundScreen } from '../screens/NotFoundScreen';
import { PatchesScreen } from '../screens/PatchesScreen';
import { PlanScreen } from '../screens/PlanScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { BookmarksScreen } from '../screens/BookmarksScreen';
import { ReferenceScreen } from '../screens/ReferenceScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SourcesScreen } from '../screens/SourcesScreen';
import { TopicScreen } from '../screens/TopicScreen';
import { TrophiesScreen } from '../screens/TrophiesScreen';
import { VehicleScreen } from '../screens/VehicleScreen';
import { VehiclesScreen } from '../screens/VehiclesScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { CrashScreen } from './CrashScreen';
import { SettingsGate } from './SettingsGate';

// Build mode of the end-to-end run: a release build that keeps the kit reference for the tap-target test.
const E2E_MODE = 'e2e';
// The release build leaves the kit reference out, since players have no use for it.
const SHOWS_KIT = import.meta.env.DEV || import.meta.env.MODE === E2E_MODE;

// The same routes serve the hash router of the app and the memory router of the tests.
// Decided at module level, where the release build can see the screen is unused and drop its code.
export const APP_ROUTES = listAppRoutes(SHOWS_KIT ? <KitScreen /> : null);

export function listAppRoutes(kitScreen: ReactElement | null): RouteObject[] {
  return [
    {
      element: <AppLayout />,
      errorElement: <CrashScreen />,
      children: [
        { path: ROUTES.welcome, element: <WelcomeScreen /> },
        ...(kitScreen ? [{ path: ROUTES.kit, element: kitScreen }] : []),
        {
          element: <SettingsGate />,
          children: [
            { path: ROUTES.home, element: <ChapterScreen /> },
            { path: ROUTES.chapter, element: <ChapterScreen /> },
            { path: ROUTES.mission, element: <MissionScreen /> },
            { path: ROUTES.guide, element: <GuideScreen /> },
            { path: ROUTES.reference, element: <ReferenceScreen /> },
            { path: ROUTES.controls, element: <ControlsScreen /> },
            { path: ROUTES.gameSettings, element: <GameSettingsScreen /> },
            { path: ROUTES.cheats, element: <CheatsScreen /> },
            { path: ROUTES.vehicles, element: <VehiclesScreen /> },
            { path: ROUTES.vehicle, element: <VehicleScreen /> },
            { path: ROUTES.endings, element: <EndingsScreen /> },
            { path: ROUTES.trophies, element: <TrophiesScreen /> },
            { path: ROUTES.map, element: <MapScreen /> },
            { path: ROUTES.mapPlace, element: <MapScreen /> },
            { path: ROUTES.progress, element: <ProgressScreen /> },
            { path: ROUTES.plan, element: <PlanScreen /> },
            { path: ROUTES.bookmarks, element: <BookmarksScreen /> },
            { path: ROUTES.sources, element: <SourcesScreen /> },
            { path: ROUTES.patches, element: <PatchesScreen /> },
            { path: ROUTES.about, element: <AboutScreen /> },
            { path: ROUTES.group, element: <GroupScreen /> },
            { path: ROUTES.topic, element: <TopicScreen /> },
            { path: ROUTES.search, element: <SearchScreen /> },
            { path: ROUTES.settings, element: <SettingsScreen /> },
          ],
        },
        { path: '*', element: <NotFoundScreen /> },
      ],
    },
  ];
}
