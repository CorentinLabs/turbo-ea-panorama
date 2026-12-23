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
      add(`b:${node.key}`, { display: node.label, depth: 0, color, blockKey: node.key, cardId: node.cardId });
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
 * The Sankey centred on one of its nodes, `focus.node`: "c:<card>", "b:<block>"
 * or "r:<linked card>". A card has the blocks it is in on its left; a block or
 * a linked card has its own cards as the first level. Then, on the right, what
 * they are linked to, level after level. Each card or linked card appears
 * once, at the first level it is reached: no loop.
 */
export function buildSankeyFocus(roots, { links: choice, cardType, look = () => ({}), typeColor = "#78909c", focus }) {
  const links = parseLinks(choice);
  const cards = new Map();
  const homes = new Map();
  const blocks = new Map();
  const walk = (node, color) => {
    blocks.set(node.key, { node, color });
    for (const card of node.cards) {
      if (!cards.has(card.id)) cards.set(card.id, { card, color });
      if (!homes.has(card.id)) homes.set(card.id, []);
      homes.get(card.id).push(node);
    }
    for (const child of node.children) walk(child, color);
  };
  for (const root of roots) walk(root, root.color);
  const key = focus?.node || (focus?.id ? `c:${focus.id}` : "");
  const kind = key.slice(0, 1);
  const id = key.slice(2);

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

  // In the direct links a node on the right is a card of the view itself.
  const startKind = kind === "r" && links?.kind === DIRECT ? "c" : kind;
  if (startKind === "c" && !cards.has(id)) return null;
  if (startKind === "b" && !blocks.has(id)) return null;
  if (startKind === "r" && !through.has(id)) return null;
  if (!["b", "c", "r"].includes(startKind)) return null;

  const nodes = [];
  const flows = [];
  const cardNode = (id, depth, column) => {
    const { card, color } = cards.get(id);
    nodes.push({ name: `c:${id}`, display: card.name, depth: column, color: look(card).color || color, cardId: id, isCard: true, level: depth });
  };
  const blockNode = (block, color, column) => nodes.push({
    name: `b:${block.key}`, display: block.label, depth: column, color: block.color || color, blockKey: block.key, cardId: block.cardId,
  });
  let column = 0;
  const seen = new Set();
  const seenVia = new Set();
  let edge = [];
  let reached = 0;
  let first = 1;
  if (startKind === "c") {
    const start = cards.get(id);
    for (const block of homes.get(id)) {
      blockNode(block, start.color, column);
      flows.push({ source: `b:${block.key}`, target: `c:${id}`, value: 1 });
    }
    column += 1;
    cardNode(id, 0, column);
    seen.add(id);
    edge = [id];
  } else {
    // A block or a linked card: its own cards are the first level.
    const own = new Set();
    if (startKind === "b") {
      const { node, color } = blocks.get(id);
      blockNode(node, color, column);
      const collect = (block) => {
        for (const card of block.cards) own.add(card.id);
        for (const child of block.children) collect(child);
      };
      collect(node);
    } else {
      nodes.push({ name: `r:${id}`, display: through.get(id).name, depth: column, color: typeColor, cardId: id });
      seenVia.add(id);
      for (const cardId of through.get(id).cards) own.add(cardId);
    }
    column += 1;
    for (const cardId of own) {
      seen.add(cardId);
      cardNode(cardId, 1, column);
      flows.push({ source: key, target: `c:${cardId}`, value: 1 });
    }
    edge = [...own];
    reached = 1;
    first = 2;
  }
  for (let step = first; step <= focus.level && edge.length; step += 1) {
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
  return { nodes, flows, columns: [...columns].map((n) => n || 0), reached, more, focus: { ...focus, node: key } };
}
