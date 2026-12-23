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
        add(`r:${rel.related_id}`, { display: cards.get(rel.related_id).card.name, depth: 2, color: typeColor, cardId: rel.related_id, isCard: true });
        flow(`c:${card.id}`, `r:${rel.related_id}`);
      }
    }
  }
  const list = [...nodes.values()];
  const columns = [0, 1, 2].map((depth) => list.filter((node) => node.depth === depth).length);
  return { nodes: list, flows: [...flows.values()], columns, right: columns[2] };
}

/**
 * The Sankey centred on one card: the blocks it is in on the left, the card,
 * then on the right what it is linked to, level after level. Each card or
 * linked card appears once, at the first level it is reached: no loop.
 */
export function buildSankeyFocus(roots, { links: choice, cardType, look = () => ({}), typeColor = "#78909c", focus }) {
  const links = parseLinks(choice);
  const cards = new Map();
  const homes = new Map();
  const walk = (node, color) => {
    for (const card of node.cards) {
      if (!cards.has(card.id)) cards.set(card.id, { card, color });
      if (!homes.has(card.id)) homes.set(card.id, []);
      homes.get(card.id).push(node);
    }
    for (const child of node.children) walk(child, color);
  };
  for (const root of roots) walk(root, root.color);
  const start = cards.get(focus?.id);
  if (!start) return null;

  // Through a type: card → linked card of that type → card. Direct: card → card.
  const through = new Map();
  const viaOf = new Map();
  for (const { card } of cards.values()) {
    for (const rel of card.relations || []) {
      if (links?.kind === "via" && rel.related_type === links.key) {
        if (!through.has(rel.related_id)) through.set(rel.related_id, { name: rel.related_name || "", cards: new Set() });
        through.get(rel.related_id).cards.add(card.id);
        if (!viaOf.has(card.id)) viaOf.set(card.id, new Set());
        viaOf.get(card.id).add(rel.related_id);
      }
    }
  }
  const directOf = (id) => {
    const found = new Set();
    for (const rel of cards.get(id)?.card.relations || []) {
      if (rel.related_type === cardType && cards.has(rel.related_id) && rel.related_id !== id) found.add(rel.related_id);
    }
    // A relation is listed on both cards, or only on one: both ways count.
    for (const { card } of cards.values()) {
      if (card.id !== id && (card.relations || []).some((rel) => rel.related_type === cardType && rel.related_id === id)) found.add(card.id);
    }
    return found;
  };

  const nodes = [];
  const flows = [];
  const cardNode = (id, depth, column) => {
    const { card, color } = cards.get(id);
    nodes.push({ name: `c:${id}`, display: card.name, depth: column, color: look(card).color || color, cardId: id, isCard: true, level: depth });
  };
  let column = 0;
  for (const block of homes.get(start.card.id)) {
    nodes.push({ name: `b:${block.key}`, display: block.label, depth: column, color: block.color || start.color, blockKey: block.key });
    flows.push({ source: `b:${block.key}`, target: `c:${start.card.id}`, value: 1 });
  }
  column += 1;
  cardNode(start.card.id, 0, column);

  const seen = new Set([start.card.id]);
  const seenVia = new Set();
  let edge = [start.card.id];
  let reached = 0;
  for (let step = 1; step <= focus.level && edge.length; step += 1) {
    const found = [];
    if (links?.kind === "via") {
      const middle = [];
      for (const from of edge) {
        for (const viaId of viaOf.get(from) || []) {
          if (seenVia.has(viaId)) continue;
          // Only what leads to someone new.
          if (![...through.get(viaId).cards].some((id) => !seen.has(id))) continue;
          seenVia.add(viaId);
          middle.push(viaId);
          flows.push({ source: `c:${from}`, target: `r:${viaId}`, value: 1 });
        }
      }
      if (!middle.length) break;
      column += 1;
      for (const viaId of middle) {
        nodes.push({ name: `r:${viaId}`, display: through.get(viaId).name, depth: column, color: typeColor, cardId: viaId, level: step });
      }
      column += 1;
      for (const viaId of middle) {
        for (const id of through.get(viaId).cards) {
          if (seen.has(id)) continue;
          seen.add(id);
          found.push(id);
          cardNode(id, step, column);
        }
        for (const id of through.get(viaId).cards) {
          if (found.includes(id)) flows.push({ source: `r:${viaId}`, target: `c:${id}`, value: 1 });
        }
      }
    } else if (links?.kind === DIRECT) {
      const next = [];
      for (const from of edge) for (const id of directOf(from)) if (!seen.has(id)) { seen.add(id); next.push([from, id]); }
      if (!next.length) break;
      column += 1;
      for (const [from, id] of next) {
        if (!found.includes(id)) {
          found.push(id);
          cardNode(id, step, column);
        }
        flows.push({ source: `c:${from}`, target: `c:${id}`, value: 1 });
      }
    }
    if (!found.length) break;
    reached = step;
    edge = found;
  }
  // One more level would bring someone new?
  const more = reached === focus.level && edge.some((from) => (links?.kind === "via"
    ? [...(viaOf.get(from) || [])].some((viaId) => !seenVia.has(viaId) && [...through.get(viaId).cards].some((id) => !seen.has(id)))
    : [...directOf(from)].some((id) => !seen.has(id))));
  const columns = [];
  for (const node of nodes) columns[node.depth] = (columns[node.depth] || 0) + 1;
  return { nodes, flows, columns: [...columns].map((n) => n || 0), reached, more, focus };
}
