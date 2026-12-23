# Changelog

All notable changes to this extension are documented here, newest first, in
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.1.0] - 2026-12-23

### Added
- One **View** menu, grouped by family, replaces the row of view buttons: maps (blocks, capability map, sunburst), links (chord, Sankey, network) and cross grid. The settings of the view shown sit together, after the ones every view shares.
- **Sunburst**: the blocks as rings; a click on a block zooms on it, the middle goes back up.
- **Chord diagram**: linked cards around a circle, grouped by the first level of the map.
- **Sankey diagram**: the blocks, the cards, then what they are linked to, one column per level. A click centres it on any node and keeps every path through it.
- **Linked by** and a chain of up to 10 levels for the chord and the Sankey: direct links, through interfaces or any related type, each level offering only the types the level before really reaches.
- **Network**: the report's cards and those of the related types chosen on one map, linked ones close together. The groups the links form are found and coloured; a click on a group keeps only it. Size by number of links or by bridge between groups, hubs left out above a number of links, the cards within 1 to 4 links of a card, and the shortest path between two cards. SVG export.
- **Cross grid**: the cards in the cells of two dimensions (related cards, fields, subtype or tags), with swap, cards or numbers in the cells, a click on a title to keep only that row or column, and CSV export.
- In the drawn views a click selects a card and a bar above the view offers to open it; a double click opens it.

### Changed
- While moving cards, a click on a card opens it on the side, and the choice of its block opens in a small panel at the bottom of the page.
- A shorter description.

## [1.0.0] - 2026-12-21

First public release.

### Added
- **Panorama report**: any card type as blocks placed on the page or as a capability map, arranged by hierarchy, related cards or attribute, with bands, colours, search, filters, time travel, a table, full screen, SVG export, print and saved reports.
- **Move cards**: drag a card to another block to replace its link, or among the cards not placed to remove it. Each change can be undone.
- **Wider cards**: a full-screen view with the sections in columns, on the card page and in the side panel.
- **Larger reports**: one button gives eight reports of Turbo EA the whole page, and the dependency tree a full screen.
- The ten languages of Turbo EA, in light and dark themes.
