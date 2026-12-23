// The Sankey view: blocks on the left, the cards in the middle, what they are
// linked to on the right. Pure functions: no React, no request.

import { DIRECT, parseLinks } from "./chord.js";

/**
 * Nodes and flows for ECharts. A card placed in two blocks gets a flow from
 * each. `typeColor` gives the colour of the cards on the right.
 */
export function buildSankey(roots, { links: choice, cardType, look = () => ({}), typeColor = "#78909c" }) {
  const links = parseLinks(choice);
  const nodes = new Map();
  const flows = new Map();
  const add = (key, node) => {
    if (!nodes.has(key)) nodes.set(key, { name: key, ...node });
    return nodes.get(key);
  };
  const flow = (source, target) => {
    const key = `${source}>${target}`;
    if (flows.has(key)) flows.get(key).value += 1;
    else flows.set(key, { source, target, value: 1 });
  };
  const cards = new Map();
  const walk = (node, color) => {
    if (node.cards.length) {
      add(`b:${node.key}`, { display: node.label, depth: 0, color, blockKey: node.key });
      for (const card of node.cards) {
        cards.set(card.id, { card, color });
        flow(`b:${node.key}`, `c:${card.id}`);
      }
    }
    for (const child of node.children) walk(child, color);
  };
  for (const root of roots) walk(root, root.color);
  for (const { card, color } of cards.values()) {
    add(`c:${card.id}`, { display: card.name, depth: 1, color: look(card).color || color, cardId: card.id });
  }
  for (const { card } of cards.values()) {
    for (const rel of card.relations || []) {
      if (links?.kind === "via" && rel.related_type === links.key) {
        add(`r:${rel.related_id}`, { display: rel.related_name || "", depth: 2, color: typeColor, cardId: rel.related_id });
        flow(`c:${card.id}`, `r:${rel.related_id}`);
      } else if (links?.kind === DIRECT && rel.related_type === cardType && cards.has(rel.related_id) && rel.related_id !== card.id) {
        add(`r:${rel.related_id}`, { display: cards.get(rel.related_id).card.name, depth: 2, color: typeColor, cardId: rel.related_id });
        flow(`c:${card.id}`, `r:${rel.related_id}`);
      }
    }
  }
  const list = [...nodes.values()];
  const columns = [0, 1, 2].map((depth) => list.filter((node) => node.depth === depth).length);
  return { nodes: list, flows: [...flows.values()], columns, right: columns[2] };
}
