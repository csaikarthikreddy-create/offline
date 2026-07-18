# Stitch Import Manifest — "Spark Collective"

Source: Stitch MCP project `projects/1336610195887841788`
Imported: 2026-07-18
Origin: STITCH, projectType TEXT_TO_UI_PRO, deviceType DESKTOP (all screens authored at desktop widths; no mobile artboards exist in the source project)

This directory is the untouched raw import. Do not hand-edit these files — treat them as source of truth for the audit/fixes pass.

## Screens (6 total)

| File | Stitch screen ID | Title (in Stitch) | Size (px) |
|---|---|---|---|
| screens/landing-page-15232257.html | 15232257ddf64e7e85ea1f532866b9f1 | Landing Page - VIBE | 2560x2048 |
| screens/discovery-330989.html | 330989409c6249cf80185e86f0653774 | Vibe - Social Event Discovery | 1280x1024 |
| screens/profile-f3eee717.html | f3eee71782ba46ca9e19eacb2dbb94ea | Profile - VIBE | 2560x4174 |
| screens/vibe-matcher-d61c71f7.html | d61c71f7365b47e89044feb8a415b99d | Vibe Matcher - VIBE | 2560x2048 |
| screens/event-details-cbdc8c20.html | cbdc8c209d634b3d8c17dc5fa5963a7a | Event Details - VIBE | 2560x2966 |
| screens/discovery-feed-81142ef3.html | 81142ef3785a424da75481aee517fa54 | Discovery Feed - VIBE | 2560x2048 |

**Note:** `discovery-330989.html` ("Vibe - Social Event Discovery") is byte-for-byte identical (md5 `b12f753b6dd628224688e7eb29c2ab95`) to `landing-page-15232257.html`. This is what the Stitch MCP server returned for that screen ID — not a download error, confirmed by diffing distinct titles/content across the other 4 files. Flagging for the audit rather than silently deduping, per source-of-truth rule.

Screenshots for each screen (thumbnail renders from Stitch, not full-resolution) are saved in `screenshots/` for visual reference during the audit.

## Design system

`design-system.md` — full design-tokens + brand doc ("Hyper-Social Framework") returned by the project's `designTheme.designMd`, saved verbatim.

## Known mismatch to flag before AUDIT

The existing `offline` project (this repo) already has an established, different design law documented in `BRAND.md` / `CLAUDE.md` and prior work (memory: lowercase type, 2-3 inks + grain, mobile-first PWA, one animated moment per screen). This Stitch import is a desktop-first, dark neon/glassmorphism "Gen Z social" system (Space Grotesk + Inter, Electric Yellow/Hyper Pink/Cyan Neon) — a different visual language than what's currently live. Confirm with the user whether this import is meant to *replace* the existing design system project-wide, or whether it's scoped to specific new screens/features, before the AUDIT step treats "the entire project" as in scope.