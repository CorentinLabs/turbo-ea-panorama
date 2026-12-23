# Panorama Wide for Turbo EA

Panorama Wide adds three things to Turbo EA:

1. the **Panorama** report, which shows a whole landscape on one screen;
2. a **full-screen view for cards**;
3. **larger reports**, for the reports Turbo EA already has.

It runs in the browser only. It has no server code, asks for no special access, creates no table and
contacts no other service. Everyone sees and changes only what their own rights allow.

Needs Turbo EA 2.247.0 or later.

## Install

1. On the server, add the publisher's public key to `.env`, then run `docker compose up -d`:

   ```
   EXTENSION_LOCAL_PUBLIC_KEYS=corentinlabs=dTiIuQKZvW/MuPYfrZdxmABiO/T6cV++8Hprj70nqpM=
   ```

   If the variable already holds keys, add this one after a comma.
2. In Turbo EA, open Admin, Extensions and install Panorama Wide: from the community list, or from the
   `.teax` file.
3. Reload the page. **Panorama** is in the Reports menu.

## The Panorama report

### Choose what is shown

- **Cards**: any visible card type, such as applications, processes or IT components.
- **Arrange by**: what the blocks are. The card's own hierarchy, a related card type (applications by
  business capability, for example), the subtype, a field, or a tag group.
- **Then by**: when the blocks come from a field, a subtype or a tag group, one or two more levels.
- **Band by**: when the blocks are cards, groups the first level by one of their fields.
- **Levels**: how many levels of the hierarchy are drawn. Cards from deeper levels move up.
- **Search** and **Filters**: by name, subtype, fields and tags.
- **Time travel**: the landscape at any past or future date, from the lifecycles of the cards and links.
  The slider can be hidden.

### Choose how it looks

- **Block view**: blocks of different sizes, placed on the page.
- **Capability map**: columns side by side, in bands if there are any.
- **Chord diagram**: the cards around a circle, grouped by the first level of the map, with a ribbon
  between each pair of linked cards. **Linked by** chooses the links: through interfaces (the flows),
  through another related type, or the direct links between cards. Point at a card to bring its links
  forward. Cards without any link are left out and counted below the circle.
- **Sunburst**: the blocks as rings, the first level in the middle and the cards outside. Click a
  block to zoom on it, the middle to go back up, a card to open it.
- **Sankey diagram**: the blocks on the left, the cards in the middle and, on the right, what
  **Linked by** names. Point at a node to bring its flows forward. The export is a PNG picture.
- **Chain of links** (chord and Sankey): next to **Linked by**, the link button adds a level, **Level
  2: linked to**, which offers only the types really linked to what the level before reached, with
  several at once if needed (for example Application, then Interface, then Data Object). Up to 10
  levels; the cross removes a level and the ones after it. In the Sankey each level is a column; in
  the chord two cards are joined when the chain leads from one to the other, or both to the same card
  at the last level.
- In the chord, sunburst and Sankey views, a **click selects** a card and a bar above the view offers
  **Open the card**. In the chord, **Centre on it** keeps only the card and the cards it is joined to.
  In the Sankey one click centres directly on any node, card, block or linked card: only the paths
  through it stay, and **Whole view** goes back to everything. A double click opens the card.
- **Table**: the same content as rows.
- **Colour cards by**: subtype, field, tag or number of linked cards, with a legend. Values without a
  colour in the metamodel get one.
- **Blocks and colours** (the settings icon):
  - drag the blocks to the top, left, centre, right or bottom of the page;
  - set the order, the width and the colour of each block;
  - use varied, random, white or single colours for the whole map, and choose the strength of the backgrounds;
  - show or hide the counts, the empty blocks, the cards without a place, the subtypes and time travel.

### Work with the map

- Click a card or a block's title to open the card in the side panel.
- **Fit the map to the screen** shows everything at once, inside the page.
- **Full screen** uses the whole display. Zoom with the wheel or the buttons, and drag to move around.
- **Export as SVG** gives a file that stays sharp at any size. Print is there too.
- **Save** keeps every setting as a saved report, to open again or to share.

### Move cards

The hand in the title bar switches this mode on and off.

- **Drag** a card to another block: its link is replaced, and keeps its attributes, description and dates.
- Or **click** the card: it opens on the side, where you can read and edit it, and a small panel at the bottom of the page lets you choose its block. This also works by keyboard and on touch screens.
- **Remove the link**: drop the card among those not placed, or use the button in the same window.
- **Undo** is offered after each change.

It works when the blocks come from related cards, from the card's own hierarchy, from the subtype or from a
single-choice or yes/no field.

Good to know:

- The change is made on the card itself, for everyone, and appears in its history.
- It needs the right to manage relations, or to edit cards for a hierarchy, a subtype or a field. Without
  it the hand is not shown.
- A new link does not end a card's approval. A new parent, subtype or field value does, as anywhere in
  Turbo EA. Undo gives the value back, not the approval.
- A card can be in several blocks. Only the link with the block it is taken from changes.
- A link with costs you are not allowed to see is not touched.

## Full-screen view for cards

A card takes the whole width and its sections are laid out in columns.

- On a card's page: in the "⋮" menu. The browser remembers the choice.
- In the side panel, from the inventory or a report: the icon next to "open the full page".

## Larger reports

A button in the title bar gives the report the whole page. The browser remembers the choice for each
report: application portfolio, flexible portfolio, capability map, lifecycle, dependencies, costs, end of
life and data quality.

The dependency tree also has a button for the full screen.

## Languages and themes

Arabic, Chinese, Danish, English, French, German, Italian, Portuguese, Russian and Spanish; light and dark.

## Limits

- Turbo EA has no official place for an extension in its reports or around a card's sections. The
  full-screen cards and larger reports therefore rely on the page as it is drawn today. If a later
  version changes it, their buttons may disappear; the cards and the reports themselves are not affected.
- Dragging a card needs a mouse or a pen. On a touch screen, tap the card instead.
- Saved Panorama reports need the extension. Uninstalling it changes no card.

## Licence

MIT, see `LICENSE`.
