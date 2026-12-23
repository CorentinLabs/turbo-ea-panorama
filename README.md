# Panorama Wide for Turbo EA

A report that shows a whole landscape on one screen in seven views, a full-screen view for cards, and larger reports.

What it does, how to install it and how to use it: [src/README.md](src/README.md).
The signed file is in the latest release.

## Pictures

Taken on a blank Turbo EA with its demo data.

### Block view

![Block view](docs/images/panorama-blocks.webp)

### Capability map, coloured by TIME model

![Capability map, coloured by TIME model](docs/images/panorama-capabilities.webp)

### The View menu, by family

![The View menu](docs/images/panorama-views-menu.webp)

### Sunburst

![Sunburst](docs/images/panorama-sunburst.webp)

### Chord diagram

![Chord diagram](docs/images/panorama-chord.webp)

### Sankey diagram, with a chain of links

![Sankey diagram](docs/images/panorama-sankey.webp)

### Network and the groups it finds

![Network](docs/images/panorama-network.webp)

### Network, the cards around one card

![Network around a card](docs/images/panorama-network-around.webp)

### Cross grid

![Cross grid](docs/images/panorama-grid.webp)

### Full screen

![Full screen](docs/images/panorama-full-screen.webp)

### Moving a card

![Moving a card](docs/images/panorama-move.webp)

### Blocks and colours

![Blocks and colours](docs/images/panorama-settings.webp)

### Normal and enlarged

| | Normal | Enlarged |
| --- | --- | --- |
| Cards from the inventory | ![Cards from the inventory, normal](docs/images/inventory-panel-default.webp) | ![Cards from the inventory, enlarged](docs/images/inventory-panel-full-screen.webp) |
| Card page | ![Card page, normal](docs/images/card-default.webp) | ![Card page, enlarged](docs/images/card-full-screen.webp) |
| Application portfolio | ![Application portfolio, normal](docs/images/report-portfolio-default.webp) | ![Application portfolio, enlarged](docs/images/report-portfolio-large.webp) |
| Flexible portfolio | ![Flexible portfolio, normal](docs/images/report-flexible-portfolio-default.webp) | ![Flexible portfolio, enlarged](docs/images/report-flexible-portfolio-large.webp) |
| Capability map | ![Capability map, normal](docs/images/report-capability-map-default.webp) | ![Capability map, enlarged](docs/images/report-capability-map-large.webp) |
| Lifecycle | ![Lifecycle, normal](docs/images/report-lifecycle-default.webp) | ![Lifecycle, enlarged](docs/images/report-lifecycle-large.webp) |
| Cost | ![Cost, normal](docs/images/report-cost-default.webp) | ![Cost, enlarged](docs/images/report-cost-large.webp) |
| End of life | ![End of life, normal](docs/images/report-eol-default.webp) | ![End of life, enlarged](docs/images/report-eol-large.webp) |
| Data quality | ![Data quality, normal](docs/images/report-data-quality-default.webp) | ![Data quality, enlarged](docs/images/report-data-quality-large.webp) |
| Dependencies | ![Dependencies, normal](docs/images/report-dependencies-default.webp) | ![Dependencies, enlarged](docs/images/report-dependencies-large.webp) |

## Develop

Plain ES modules, no build step. `node --test tests/` runs the tests.
`./build.sh <teax.py> <signing key file>` lints, signs and verifies the file;
`teax.py` is in `scripts/extension-tools` of the Turbo EA repository.

## Licence

MIT, see [LICENSE](LICENSE).
