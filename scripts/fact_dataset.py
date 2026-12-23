"""Shapes of the fact data: the loaded dataset and the closed sets of values its records use."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum


class ClaimStatus(StrEnum):
    # Two independent sources and the tier rules hold.
    VERIFIED = "verified"
    # Sources disagree, so every variant is shown with its sources.
    DISPUTED = "disputed"
    # Not enough sources yet. Kept in data, left out of the manual.
    UNVERIFIED = "unverified"
    # Shown to be false. Kept in data so nobody checks it again.
    REJECTED = "rejected"


# Statuses that reach the manual and the app.
PUBLISHABLE = (ClaimStatus.VERIFIED, ClaimStatus.DISPUTED)

# The manual's contents page of each language. It sits next to the topic pages, so no topic id may take the name.
# Kept here so datamodel can reserve it without importing the manual modules.
INDEX_PAGE_NAME = "index"


class Confidence(StrEnum):
    # A tier A source backs the claim.
    HIGH = "high"
    # Strong sources back the claim, none of them tier A.
    MEDIUM = "medium"
    # Fan databases back the claim without a strong source, or the evidence is thin.
    LOW = "low"


class TopicGroup(StrEnum):
    """Groups of the reference screen, in the order the app shows them."""

    # Story missions, missables of each chapter, the finale and the cast.
    STORY = "story"
    # Money by chapter and after the story, how money works, robberies and gang jobs.
    MONEY = "money"
    # The 100% checklist, trophies, collectibles and their spots.
    COMPLETION = "completion"
    # Side activities, random events, side chains, radio, fishing, hunting and photo mode.
    ACTIVITIES = "activities"
    # Cars, story vehicles, tuning, aircraft and boats.
    VEHICLES = "vehicles"
    # Weapon lists, unique weapons, health and fighting.
    COMBAT = "combat"
    # Rules that work across the whole game: wanted level, stats, training, Focus, partner, phone, saves, street crime.
    SYSTEMS = "systems"
    # Regions, districts, safehouses, shops and the map.
    WORLD = "world"
    # PS5 controls, settings and cheat codes.
    CONTROLS = "controls"


class RecordVisibility(StrEnum):
    # Every claim the record rests on is verified.
    PUBLISHED = "published"
    # The record is shown with a warning: one of its claims is disputed.
    CAVEAT = "caveat"
    # One of its claims is unverified, rejected or missing, so the record stays out of the manual.
    HIDDEN = "hidden"


# A record together with how visible it is: published or with a disputed flag, never hidden.
ShownRecord = tuple[dict, RecordVisibility]


@dataclass
class Dataset:
    sources: dict[str, dict] = field(default_factory=dict)
    patches: dict[str, dict] = field(default_factory=dict)
    topics: dict[str, dict] = field(default_factory=dict)
    claims: dict[str, dict] = field(default_factory=dict)
    tips: dict[str, dict] = field(default_factory=dict)
    controls: dict[str, dict] = field(default_factory=dict)
    settings: dict[str, dict] = field(default_factory=dict)
    cheats: dict[str, dict] = field(default_factory=dict)
    chapters: dict[str, dict] = field(default_factory=dict)
    missions: dict[str, dict] = field(default_factory=dict)
    endings: dict[str, dict] = field(default_factory=dict)
    regions: dict[str, dict] = field(default_factory=dict)
    # Landmarks of gtadb.org that points on the map take their coordinates from.
    anchors: dict[str, dict] = field(default_factory=dict)
    locations: dict[str, dict] = field(default_factory=dict)
    collectibles: dict[str, dict] = field(default_factory=dict)
    vehicles: dict[str, dict] = field(default_factory=dict)
    trophies: dict[str, dict] = field(default_factory=dict)
    # Detailed cards: what to do step by step, where, until when and what if it is missed.
    guides: dict[str, dict] = field(default_factory=dict)
    # Cells of the map scheme, keyed by the id of the place each one holds.
    map_cells: dict[str, dict] = field(default_factory=dict)
    errors: list[str] = field(default_factory=list)
