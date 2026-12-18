"""Compact JSON as the bundle writes it and as the app stores marks with JSON.stringify: no whitespace, text as is."""

from __future__ import annotations

# Separators of compact JSON, so nothing carries whitespace.
COMPACT_SEPARATORS = (",", ":")
