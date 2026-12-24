import { vi } from 'vitest';

import type { BundleManifest, Guide, Location, Region } from '../libs/bundle/bundleTypes';
import {
  MAIN_FILE,
  MAIN_FILE_EN,
  MAIN_FILE_RU,
  MANIFEST,
  MAP_STATE_FILE,
  MAP_STATE_FILE_EN,
  MAP_STATE_SVG,
  SOURCES,
  SOURCES_FILE,
} from './fixtures/bundleFixture';

const RESPONSES: Record<string, unknown> = {
  [MAIN_FILE_RU]: MAIN_FILE,
  [MAIN_FILE_EN]: { ...MAIN_FILE, lang: 'en' },
  [SOURCES_FILE]: SOURCES,
  [MAP_STATE_FILE]: MAP_STATE_SVG,
  [MAP_STATE_FILE_EN]: MAP_STATE_SVG,
};

export interface FakeBundleServer {
  requests: string[];
  // Cache mode each file was last asked with.
  cacheModes: Map<string, RequestCache | undefined>;
  // Names answered 503, as on a dropped connection.
  failing: Set<string>;
  // Names answered 404, as after a deploy that replaced the hashed files.
  missing: Set<string>;
  // While set, every answer waits for it, so a test can look at a request in flight.
  gate: Promise<void> | null;
  // Names held by the gate. Empty holds every answer.
  gated: Set<string>;
  // What manifest.json answers. A test deploys a new bundle by renaming files here and in `renamed`.
  manifest: BundleManifest;
  // New file name to the old one whose content it serves, as after a deploy with the same data.
  renamed: Map<string, string>;
  // Guides of the main file in either language, or none at all as in a bundle built before there were guides.
  guides: Guide[] | undefined;
  // Ids of the facts that name a hidden trophy; none in the fixture.
  hiddenTrophyFacts: Set<string>;
  // Points over those of the fixture, for a test that needs several on the map.
  extraLocations: Location[];
  // Places over those of the fixture. One with an id of the fixture takes its place.
  extraRegions: Region[];
}

// The one network double of the suite: answers bundle requests by file name.
export function installFakeBundleServer(): FakeBundleServer {
  const server: FakeBundleServer = {
    requests: [],
    cacheModes: new Map(),
    failing: new Set(),
    missing: new Set(),
    gate: null,
    gated: new Set(),
    manifest: MANIFEST,
    renamed: new Map(),
    guides: [],
    hiddenTrophyFacts: new Set(),
    extraLocations: [],
    extraRegions: [],
  };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const fileName = String(input).split('/').pop() ?? '';
    server.requests.push(fileName);
    server.cacheModes.set(fileName, init?.cache);
    if (server.gated.size === 0 || server.gated.has(fileName)) {
      await server.gate;
    }
    const contentName = server.renamed.get(fileName) ?? fileName;
    const body = fileName === 'manifest.json' ? server.manifest : RESPONSES[contentName];
    if (body === undefined || server.missing.has(fileName)) {
      return new Response('', { status: 404 });
    }
    if (server.failing.has(fileName)) {
      return new Response('', { status: 503 });
    }
    // A map scheme is text, every other bundle file is JSON.
    if (typeof body === 'string') {
      return new Response(body);
    }
    const isMainFile = contentName === MAIN_FILE_RU || contentName === MAIN_FILE_EN;
    const locations = [...MAIN_FILE.locations, ...server.extraLocations];
    const regions = [
      ...new Map([...MAIN_FILE.regions, ...server.extraRegions].map((place) => [place.id, place])).values(),
    ];
    const facts = MAIN_FILE.facts.map((fact) =>
      server.hiddenTrophyFacts.has(fact.id) ? { ...fact, names_hidden_trophy: true } : fact,
    );
    return Response.json(isMainFile ? { ...body, facts, guides: server.guides, locations, regions } : body);
  });
  return server;
}
