# Changelog

All notable changes to this extension are documented here, newest first, in
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format.

## [1.4.0] - 2026-12-23

### Added
- Chain of links in the chord and Sankey views: after **Linked by**, add up to 10 levels, each linked to one or more card types, offered from what the level before really reaches. In the Sankey each level is a column; in the chord two cards are joined when the chain joins them.

### Changed
- In the Sankey, centring on a node keeps every path through it, on both sides, whatever the column.
- The level buttons of the selection bar are gone: the chain of links replaces them.

## [1.3.1] - 2026-12-23

### Changed
- In the Sankey view one click centres it on the node clicked, in any column: a card, a block on the left, or a linked card on the right. A block or a linked card has its own cards as the first level. A click on another node centres on it; "Whole view" goes back to everything.

## [1.3.0] - 2026-12-23

### Changed
- In the chord, sunburst and Sankey views a click selects a card instead of opening it. A bar above the view names it, opens its card, and can centre the view on it. A double click still opens the card.
- No more frame around a clicked element in these views; a thin line still marks it for keyboard users.

### Added
- Centre on a card, in the chord and Sankey views: only the card and what it is linked to stay, level after level. Level 1 shows its own links, "+" adds the links of the cards just reached, "−" takes them away. In the Sankey the blocks of the card are on the left and each level goes further right; a card is shown once, at the first level it is reached.

## [1.2.0] - 2026-12-23

### Added
- A sunburst view: the map's blocks as rings, the first level in the middle and the cards outside. A click on a block zooms on it, a click in the middle goes back up, a click on a card opens it. SVG export.
- A Sankey view: the blocks on the left, the cards in the middle and what they are linked to on the right (interfaces, another related type, or the cards they are directly linked to). Pointing at a node brings its flows forward; a click on a card opens it. PNG export.

## [1.1.0] - 2026-12-23

### Added
- A chord diagram, the third view of the Panorama report beside the block view and the capability map. The cards stand around a circle, grouped by the first level of the map, and a ribbon joins each pair of linked cards: through interfaces (flows), through any other related type, or by their direct links. Same cards, filters, time travel and colours as the map. Pointing at a card brings its links forward; a click opens it on the side. Zoom, full screen and SVG export.

## [1.0.1] - 2026-12-21

### Changed
- While moving cards, a click on a card opens it on the side, as everywhere else, so it can be read and edited. The choice of its block opens in a small panel at the bottom of the page instead of a window in the middle of the screen.

## [1.0.0] - 2026-12-21

First public release.

### Added
- **Panorama report**: any card type as blocks placed on the page or as a capability map, arranged by hierarchy, related cards or attribute, with bands, colours, search, filters, time travel, a table, full screen, SVG export, print and saved reports.
- **Move cards**: drag a card to another block to replace its link, or among the cards not placed to remove it. Each change can be undone.
- **Wider cards**: a full-screen view with the sections in columns, on the card page and in the side panel.
- **Larger reports**: one button gives eight reports of Turbo EA the whole page, and the dependency tree a full screen.
- The ten languages of Turbo EA, in light and dark themes.
