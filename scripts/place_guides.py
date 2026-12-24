"""Guides by the place of the map their "where" line names, so the screen of a place can offer them.

The points a guide links to are left to the app, which offers the guide on the card of the point itself.
"""

from __future__ import annotations

import re

# Word the English title of a county ends with. A guide may name the county without it.
COUNTY_SUFFIX = " County"
# What follows a place's name in the name of something else: the Moreau River runs far past Moreau.
OTHER_NAME_ENDING = " River"


def map_guides_to_places(guides: list[dict], places: list[dict]) -> dict[str, list[str]]:
    """Return the ids of the guides of each place, in the order of the guides.

    The English text is read for both languages, since its place names have no cases.
    """
    return {
        place["id"]: [guide["id"] for guide in guides if _names_place(guide.get("where"), place)]
        for place in places
    }


def _names_place(where: dict | None, place: dict) -> bool:
    if not where:
        return False
    name = re.escape(place["title"]["en"].removesuffix(COUNTY_SUFFIX))
    return re.search(rf"\b{name}\b(?!{OTHER_NAME_ENDING}\b)", where["en"]) is not None
