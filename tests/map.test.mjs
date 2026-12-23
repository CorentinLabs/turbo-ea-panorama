// node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// The browser loads the sources as modules; node needs to be told they are.
const dir = mkdtempSync(join(tmpdir(), "panorama-"));
writeFileSync(join(dir, "package.json"), '{"type":"module"}');
for (const file of ["model.js", "layout.js", "moves.js", "chord.js", "sunburst.js", "chain.js", "grid.js", "network.js"]) {
  copyFileSync(fileURLToPath(new URL(`../src/frontend/${file}`, import.meta.url)), join(dir, file));
}
const { buildTree, countCards, NONE } = await import(pathToFileURL(join(dir, "model.js")));
const { layoutMap } = await import(pathToFileURL(join(dir, "layout.js")));

const ctx = { schema: [{ fields: [{ key: "kind", type: "single_select", options: [{ key: "b" }, { key: "a" }] }] }], subtypes: [], tagGroups: [], locale: "en", t: (key) => key };
const base = { arrange: "", then: "", third: "", depth: 0, showEmpty: true, showUnplaced: true, blocks: {} };
const card = (id, extra) => ({ id, name: id, attributes: {}, relations: [], ...extra });
const tree = (config, data) => buildTree({ items: [], allItems: [], structure: [], config: { ...base, ...config }, ctx, structureCtx: ctx, ...data });
const linked = (id, ...to) => card(id, { relations: to.map((related_id) => ({ related_type: "Service", related_id })) });
const structure = [card("outer"), card("block", { parent_id: "outer" }), card("empty")];

test("a card linked to a block and to the one around it is drawn in the block only", () => {
  const roots = tree({ arrange: "rel:Service" }, { items: [linked("x", "outer", "block")], structure });
  const block = roots.find((node) => node.key === "outer");
  assert.equal(block.cards.length, 0);
  assert.equal(block.children[0].cards[0].id, "x");
});

test("unplaced cards and empty blocks follow the options", () => {
  const data = { items: [linked("x", "block"), card("y")], structure };
  assert.ok(tree({ arrange: "rel:Service" }, data).some((node) => node.key === NONE));
  const kept = tree({ arrange: "rel:Service", showEmpty: false, showUnplaced: false }, data);
  assert.deepEqual(kept.map((node) => node.key), ["outer"]);
});

test("a parent cycle does not hang or lose the other cards", () => {
  const roots = tree({ arrange: "rel:Service" }, { items: [], structure: [card("a", { parent_id: "b" }), card("b", { parent_id: "a" }), card("c")] });
  assert.ok(roots.some((node) => node.key === "c"));
});

test("attribute groups follow the order of the options", () => {
  const items = [card("x", { attributes: { kind: "a" } }), card("y", { attributes: { kind: "b" } }), card("z")];
  assert.deepEqual(tree({ arrange: "attr:kind" }, { items, allItems: items }).map((n) => n.key), ["b", "a", NONE]);
});

for (const layout of ["plan", "columns"]) {
  test(`${layout}: every card is drawn inside the map`, () => {
    const items = Array.from({ length: 300 }, (_, i) => linked(`Card number ${i}`, i % 3 ? "block" : "outer"));
    const roots = tree({ arrange: "rel:Service" }, { items, structure });
    assert.equal(roots.reduce((sum, node) => sum + countCards(node), 0), 300);
    const map = layoutMap(roots, { layout, aspect: 1.8, look: () => ({}), t: ctx.t, showCounts: true, background: "soft", hasBands: false });
    assert.equal(new Set(map.groups.filter((g) => g.isCard).map((g) => g.cardId)).size, 300);
    for (const { shapes } of map.groups) for (const s of shapes) {
      if (s.tag !== "rect") continue;
      assert.ok(s.x >= -0.1 && s.y >= -0.1 && s.x + s.width <= map.width + 1 && s.y + s.height <= map.height + 1, JSON.stringify(s));
    }
  });
}

test("placed blocks: top above, left before right, moving one keeps its colour", () => {
  const cards = ["a", "b", "c", "d", "e"].map((id) => card(id));
  const plain = tree({ arrange: "rel:Service" }, { structure: cards });
  const places = { a: "bottom", b: "right", c: "top", d: "left" };
  const blocks = Object.fromEntries(Object.entries(places).map(([key, place], i) => [key, { place, order: 4 - i }]));
  const roots = tree({ arrange: "rel:Service", blocks }, { structure: cards });
  for (const root of roots) assert.equal(root.color, plain.find((node) => node.key === root.key).color);
  const map = layoutMap(roots, { layout: "plan", aspect: 1.8, look: () => ({}), t: ctx.t, showCounts: true, background: "soft", hasBands: false });
  const head = Object.fromEntries(map.groups.filter((g) => g.shapes[0].tag === "header").map((g) => [g.cardId, g.shapes[0]]));
  assert.ok(head.c.y < head.d.y && head.d.y === head.e.y && head.e.y === head.b.y && head.b.y < head.a.y);
  assert.ok(head.d.x < head.e.x && head.e.x < head.b.x);
});

test("text reaches 4.5:1 on every block colour", async () => {
  const { contrast, textOn } = await import(pathToFileURL(join(dir, "layout.js")));
  const { PALETTE, NEUTRAL } = await import(pathToFileURL(join(dir, "model.js")));
  for (const color of [...PALETTE, NEUTRAL, "#ffa31f", "#777777", "#ffffff"]) assert.ok(contrast(textOn(color), color) >= 4.5, color);
  for (const color of [...PALETTE, NEUTRAL]) assert.equal(textOn(color), "#ffffff", color);
});

test("a page width is kept, and the subtype follows the title inside its block", async () => {
  const { layoutMap } = await import(pathToFileURL(join(dir, "layout.js")));
  const cards = [card("outer"), card("block", { parent_id: "outer" })];
  const roots = tree({ arrange: "rel:Service" }, { structure: cards, items: [linked("x", "block")] });
  for (const layout of ["plan", "columns"]) {
    const options = { layout, width: 900, background: "soft", look: () => ({}), t: (k) => k, showCounts: true };
    const plain = layoutMap(roots, options);
    const named = layoutMap(roots, { ...options, subtypeOf: () => "Level" });
    const texts = (map) => map.groups.flatMap((g) => g.shapes).filter((s) => s.text === "Level");
    assert.equal(named.width, 900);
    assert.equal(texts(plain).length, 0);
    assert.equal(texts(named).length, 2, layout);
    for (const g of named.groups) for (const s of g.shapes) if (s.width) assert.ok(s.x + s.width <= 901, layout);
  }
});

test("one colour choice for the whole map, and a block keeps its own", async () => {
  const { layoutMap } = await import(pathToFileURL(join(dir, "layout.js")));
  const cards = ["a", "b", "c", "d"].map((id) => card(id));
  const colors = (config) => tree({ arrange: "rel:Service", ...config }, { structure: cards }).map((root) => root.color);
  const varied = colors({});
  assert.deepEqual(new Set(colors({ colors: "#ffffff" })), new Set(["#ffffff"]));
  assert.deepEqual(colors({ colors: "#123456", blocks: { b: { color: "#abcdef" } } }).filter((c) => c !== "#123456"), ["#abcdef"]);
  assert.deepEqual(colors({ colors: "random:7" }), colors({ colors: "random:7" }));
  assert.ok([1, 2, 3].some((seed) => colors({ colors: `random:${seed}` }).join() !== varied.join()));
  for (const layout of ["plan", "columns"]) {
    const roots = tree({ arrange: "rel:Service", colors: "#ffffff" }, { structure: cards, items: [linked("x", "a")] });
    const map = layoutMap(roots, { layout, width: 900, background: "strong", look: () => ({}), t: (k) => k, showCounts: true });
    const boxes = map.groups.map((g) => g.shapes[0]).filter((s) => s.tag === "rect" && !s.strokeDasharray);
    assert.ok(boxes.length && boxes.every((s) => s.fill === "#ffffff" && s.stroke !== "#ffffff"), layout);
  }
});

test("values without a colour get their own, the metamodel's colours stay", async () => {
  const { valueColors, cardLook, NEUTRAL } = await import(pathToFileURL(join(dir, "model.js")));
  const subtypes = [{ key: "one" }, { key: "two" }, { key: "three", color: "#3949ab" }];
  const own = { ...ctx, subtypes };
  const colors = valueColors([], "subtype", own);
  assert.equal(colors.get("three"), "#3949ab");
  assert.equal(new Set(colors.values()).size, 3);
  const look = cardLook(card("x", { subtype: "one" }), "subtype", own, colors);
  assert.ok(look.color && look.color !== NEUTRAL);
  assert.equal(cardLook(card("y"), "subtype", own, colors).color, "#cfd8dc");
  const same = valueColors([], "subtype", { ...ctx, subtypes: subtypes.map((s) => ({ ...s, color: "#999999" })) });
  assert.equal(new Set(same.values()).size, 3);
  // Free text: the values come from the cards.
  const text = { ...ctx, schema: [{ fields: [{ key: "city", type: "text" }] }] };
  const cities = ["Lyon", "Paris", "Lyon"].map((city, i) => card(`c${i}`, { attributes: { city } }));
  assert.equal(new Set(valueColors(cities, "attr:city", text).values()).size, 2);
});

const { canMove, fieldMove, moveTargets, relationMove, saveRelations } = await import(pathToFileURL(join(dir, "moves.js")));
const link = (id, to, extra) => ({ id, type: "uses", source_id: "x", target_id: to, attributes: { note: id }, ...extra });
const parents = new Map([["outer", null], ["block", "outer"], ["empty", null]]);

test("moving a card replaces its link and keeps what the link says", () => {
  const relations = [link("1", "block"), link("2", "outer"), link("3", "elsewhere")];
  const { create, remove } = relationMove({ relations, cardId: "x", from: "block", to: "empty", parents });
  // The hidden link to the level above goes too, the other links stay.
  assert.deepEqual(remove.map((r) => r.id), ["1", "2"]);
  assert.deepEqual(create.map((r) => [r.target_id, r.attributes.note]), [["empty", "1"]]);
  // From the outer level to the block inside it, and back out of a folded level.
  const inwards = relationMove({ relations: [link("2", "outer")], cardId: "x", from: "outer", to: "block", parents });
  assert.deepEqual([inwards.create[0].target_id, inwards.remove[0].id], ["block", "2"]);
  assert.deepEqual(relationMove({ relations: [link("1", "block")], cardId: "x", from: "outer", to: "empty", parents }).remove.map((r) => r.id), ["1"]);
});

test("removing a card's link leaves its other blocks alone", () => {
  const relations = [link("1", "block"), link("2", "outer"), link("3", "empty")];
  const { create, remove } = relationMove({ relations, cardId: "x", from: "block", to: null, parents });
  assert.deepEqual(create, []);
  assert.deepEqual(remove.map((relation) => relation.id), ["1", "2"]);
  const roots = tree({ arrange: "rel:Service", moving: true }, { items: [], structure });
  assert.equal(moveTargets(roots, "rel:Service").find((entry) => entry.outside).key, NONE);
});

test("every language has the texts of the English one, with their placeholders", async () => {
  const folder = new URL("../src/frontend/texts/", import.meta.url);
  const load = async (file) => {
    copyFileSync(fileURLToPath(new URL(file, folder)), join(dir, file));
    return (await import(pathToFileURL(join(dir, file)))).default;
  };
  const marks = (text) => (text.match(/\{\w+\}/g) || []).sort();
  const english = await load("en.js");
  const files = readdirSync(folder);
  assert.equal(files.length, 10);
  for (const file of files) {
    const texts = await load(file);
    assert.deepEqual(Object.keys(texts), Object.keys(english), file);
    for (const [key, text] of Object.entries(texts)) assert.deepEqual(marks(text), marks(english[key]), `${file} ${key}`);
  }
});

test("a damaged or hostile saved report falls back to safe settings", async () => {
  const { readConfig } = await import(pathToFileURL(join(dir, "model.js")));
  const defaults = { layout: "plan", depth: 0, filters: {}, blocks: {}, colors: "" };
  assert.deepEqual(readConfig(null, defaults), defaults);
  assert.deepEqual(readConfig({ layout: 3, depth: "2", filters: [], blocks: "x", colors: "url(//x)" }, defaults), defaults);
  const read = readConfig({
    filters: { subtype: ["a"], bad: "a" }, colors: "random:12",
    blocks: { a: { color: "url(//x)", width: 900, order: 1, place: "top" }, b: { color: "#AABBCC", width: 25, place: "elsewhere" }, c: null },
  }, defaults);
  assert.deepEqual(read.filters, { subtype: ["a"] });
  assert.deepEqual(read.blocks, { a: { order: 1, place: "top" }, b: { width: 25, color: "#AABBCC" } });
  assert.equal(read.colors, "random:12");
});

test("names with special characters are shown as they are", async () => {
  mkdirSync(join(dir, "texts"), { recursive: true });
  const folder = new URL("../src/frontend/texts/", import.meta.url);
  for (const file of readdirSync(folder)) copyFileSync(fileURLToPath(new URL(file, folder)), join(dir, "texts", file));
  copyFileSync(fileURLToPath(new URL("../src/frontend/i18n.js", import.meta.url)), join(dir, "i18n.js"));
  const { translate } = await import(pathToFileURL(join(dir, "i18n.js")));
  assert.equal(translate("en", "moved", { card: "A $& {block}", block: "B" }), "“A $& {block}” is now in “B”.");
  assert.equal(translate("pt-BR", "undo"), "Desfazer");
  assert.equal(translate("xx", "undo"), "Undo");
});

test("a failed move puts the links back", async () => {
  const calls = [];
  const api = {
    post: async (_path, body) => { calls.push(`+${body.target_id}`); return { id: `new-${body.target_id}` }; },
    delete: async (path) => { if (path.endsWith("/2")) throw new Error("no"); calls.push(`-${path.split("/").pop()}`); },
  };
  await assert.rejects(saveRelations(api, { create: [link("", "empty")], remove: [link("1", "block"), link("2", "outer")] }));
  assert.deepEqual(calls, ["+empty", "-1", "+block", "-new-empty"]);
});

test("in attribute blocks a move sets each level's value", () => {
  assert.ok(canMove(["attr:kind", "", ""], ctx.schema));
  assert.ok(!canMove(["tag:1", "", ""], ctx.schema));
  const items = [card("x", { subtype: "s", attributes: { kind: "a", other: 1 } }), card("y")];
  const roots = tree({ arrange: "subtype", then: "attr:kind" }, { items });
  const [target] = moveTargets(roots, "subtype");
  assert.deepEqual(target.node.values, ["s", "a"]);
  const patch = fieldMove({ card: items[0], dimensions: [{ kind: "subtype" }, { kind: "attr", key: "kind" }], values: ["s", "b"], schema: ctx.schema });
  assert.deepEqual(patch, { subtype: "s", attributes: { kind: "b", other: 1 } });
});

const chordModule = await import(pathToFileURL(join(dir, "chord.js")));

test("chord: cards linked through the same interface form one pair, with its name", () => {
  const via = (id, ...to) => card(id, { relations: to.map(([related_id, related_name]) => ({ related_type: "Interface", related_id, related_name })) });
  const cards = [via("a", ["i1", "Orders"], ["i2", "Stock"]), via("b", ["i1", "Orders"], ["i2", "Stock"]), via("c", ["i2", "Stock"]), via("d")];
  const pairs = chordModule.chordLinks(cards, chordModule.parseLinks("via:Interface"), "Application");
  const ab = pairs.find((p) => p.a === "a" && p.b === "b");
  assert.deepEqual(ab.via.sort(), ["Orders", "Stock"]);
  assert.equal(ab.weight, 2);
  assert.equal(pairs.length, 3);
});

test("chord: direct links count once whatever their direction", () => {
  const app = (id, ...to) => card(id, { relations: to.map((related_id) => ({ related_type: "Application", related_id })) });
  const pairs = chordModule.chordLinks([app("a", "b"), app("b", "a"), app("c", "x")], chordModule.parseLinks("direct"), "Application");
  assert.equal(pairs.length, 1);
});

test("chord: a card placed twice is drawn once, cards without links are counted apart", () => {
  const roots = tree({ arrange: "rel:Service" }, {
    items: [linked("a", "outer", "empty"), card("b", { relations: [{ related_type: "Service", related_id: "empty" }, { related_type: "Application", related_id: "a" }] }), card("lonely")],
    structure,
  });
  const chord = chordModule.layoutChord(roots, { links: "direct", cardType: "Application", colors: { ink: "#000" }, groupColor: (root) => root.color });
  assert.deepEqual(chord.nodes.map((n) => n.id).sort(), ["a", "b"]);
  assert.equal(chord.hidden, 1);
  assert.equal(chord.ribbons.length, 1);
  assert.ok(chord.ribbons[0].d.startsWith("M"));
});

const { layoutSunburst } = await import(pathToFileURL(join(dir, "sunburst.js")));
const chain = await import(pathToFileURL(join(dir, "chain.js")));
const linkedTree = () => tree({ arrange: "rel:Service", showEmpty: false }, {
  items: [linked("a", "block"), linked("b", "block", "empty"), card("c", { relations: [{ related_type: "Interface", related_id: "i", related_name: "Feed" }, { related_type: "Service", related_id: "empty" }] })],
  structure,
});

test("sunburst: one slice per block and per placed card, zoom keeps the branch", () => {
  const colors = { paper: "#ffffff" };
  const all = layoutSunburst(linkedTree(), { colors });
  assert.equal(all.arcs.filter((arc) => arc.cardId).length, 4);
  const zoomed = layoutSunburst(linkedTree(), { path: ["outer"], colors });
  assert.deepEqual(zoomed.arcs.map((arc) => arc.cardId || arc.key).sort(), ["a", "b", "block"]);
  assert.equal(zoomed.trail[0].key, "outer");
});

test("sankey: blocks to cards to the linked type, a card placed twice has two flows in", () => {
  const roots = linkedTree();
  const index = chain.linkIndex([{ type: "Application", items: roots.flatMap(function all(node) { return [...node.cards, ...node.children.flatMap(all)]; }) }]);
  const sankey = chain.buildSankeyChain(roots, { steps: chain.chainSteps("via:Interface", [], "Application"), index });
  assert.equal(sankey.flows.filter((f) => f.target === "c:b").length, 2);
  assert.ok(sankey.flows.some((f) => f.source === "c:c" && f.target === "l1:i"));
  assert.deepEqual(sankey.columns, [2, 3, 1]);
});

test("chord: centred on a card, one level of links after another", () => {
  const app = (id, ...to) => card(id, { relations: to.map((related_id) => ({ related_type: "Application", related_id })) });
  const pairs = chordModule.chordLinks([app("a", "b"), app("b", "c"), app("c", "d"), app("d")], chordModule.parseLinks("direct"), "Application");
  const one = chordModule.neighbourhood(pairs, "a", 1);
  assert.deepEqual([...one.ids].sort(), ["a", "b"]);
  assert.equal(one.more, true);
  assert.equal(chordModule.neighbourhood(pairs, "a", 3).more, false);
});

// Two apps, each with an interface; both interfaces carry the same data object.
const chainLists = () => [
  { type: "Application", items: [
    card("a", { relations: [{ related_type: "Interface", related_id: "i1", related_name: "I1" }] }),
    card("b", { relations: [{ related_type: "Interface", related_id: "i2", related_name: "I2" }] }),
    card("c"),
  ] },
  { type: "Interface", items: [
    card("i1", { relations: [{ related_type: "Application", related_id: "a" }, { related_type: "DataObject", related_id: "d", related_name: "Order" }] }),
    card("i2", { relations: [{ related_type: "DataObject", related_id: "d", related_name: "Order" }] }),
  ] },
];

test("chain: each level follows the types chosen, never straight back", () => {
  const index = chain.linkIndex(chainLists());
  const steps = chain.chainSteps("via:Interface", [["DataObject"], ["Interface"]], "Application");
  assert.deepEqual(steps, [["Interface"], ["DataObject"], ["Interface"]]);
  const levels = chain.walkChain(["a"], steps, index);
  assert.deepEqual(levels.map((level) => [...level.keys()].sort()), [["i1"], ["d"], ["i2"]]);
  assert.deepEqual(chain.nextTypes(chain.walkChain(["a"], steps.slice(0, 1), index), index), [{ type: "DataObject", count: 1 }]);
  assert.equal(chain.chainSteps("direct", Array.from({ length: 40 }, () => ["X"]), "Application").length, chain.MAX_LEVELS);
});

// A → f1 → B → f2 → C → f3 → A: flows with a direction, a loop at the end,
// f2 carrying the data object "d".
function flowLists() {
  const rel = (id, type, way, direction = "incoming") => ({ related_id: id, related_name: id.toUpperCase(), related_type: type, direction, attributes: way ? { flowDirection: way } : {} });
  return [
    { type: "Application", items: ["A", "B", "C"].map((id) => ({ id, name: id, relations: [] })) },
    { type: "Interface", items: [
      { id: "f1", name: "f1", relations: [rel("A", "Application", "forward"), rel("B", "Application", "reverse")] },
      { id: "f2", name: "f2", relations: [rel("B", "Application", "forward"), rel("C", "Application", "reverse"), rel("d", "DataObject", null, "outgoing")] },
      { id: "f3", name: "f3", relations: [rel("C", "Application", "forward"), rel("A", "Application", "reverse")] },
    ] },
  ];
}

test("chain: the flows' direction, to the end of the chain, a loop stops it", () => {
  const index = chain.linkIndex(flowLists());
  const steps = chain.chainSteps("via:Interface", [["Application"]], "Application", { repeat: true });
  assert.equal(steps.length, chain.MAX_LEVELS);
  const ids = (levels) => levels.map((level) => [...level.keys()].sort());
  assert.deepEqual(ids(chain.walkChain(["A"], steps, index, { way: chain.DOWN })), [["f1"], ["B"], ["f2"], ["C"], ["f3"]]);
  assert.deepEqual(ids(chain.walkChain(["A"], steps, index, { way: chain.UP })), [["f3"], ["C"], ["f2"], ["B"], ["f1"]]);
  // Both ways, each element once, at the first level it is reached.
  assert.deepEqual(ids(chain.walkChain(["A"], steps, index)), [["f1", "f3"], ["B", "C"], ["f2"]]);
  // Only the flows that carry "d".
  const carried = { way: chain.DOWN, through: new Set(["d"]), carrier: "Interface" };
  assert.deepEqual(ids(chain.walkChain(["B"], steps, index, carried)), [["f2"], ["C"]]);
  assert.deepEqual(ids(chain.walkChain(["A"], steps, index, carried)), []);
});

test("sankey: centred on a card, its own chain from it", () => {
  const index = chain.linkIndex(flowLists());
  const roots = [{ key: "x", label: "X", color: "#333", children: [], cards: flowLists()[0].items }];
  const steps = chain.chainSteps("via:Interface", [["Application"]], "Application", { repeat: true });
  const onA = chain.buildSankeyChain(roots, { steps, index, walking: { way: chain.DOWN }, from: "A" });
  assert.deepEqual(onA.nodes.map((n) => n.name), ["b:x", "c:A", "l1:f1", "l2:B", "l3:f2", "l4:C", "l5:f3"]);
  const onF2 = chain.buildSankeyChain(roots, { steps: chain.chainSteps("direct", [], "Interface", { repeat: true }).map(() => ["Application", "Interface"]), index, walking: { way: chain.DOWN }, from: "f2" });
  assert.equal(onF2.nodes[0].name, "c:f2");
});

test("chain: the chord joins the cards that reach the same element at the last level", () => {
  const index = chain.linkIndex(chainLists());
  const cards = chainLists()[0].items;
  const pairs = chain.chainPairs(cards, chain.chainSteps("via:Interface", [["DataObject"]], "Application"), index);
  assert.deepEqual(pairs, [{ a: "a", b: "b", via: ["Order"], weight: 1 }]);
  const back = chain.chainPairs(cards, chain.chainSteps("via:Interface", [["DataObject"], ["Interface"], ["Application"]], "Application"), index);
  assert.deepEqual(back.map((p) => [p.a, p.b]), [["a", "b"]]);
});

test("sankey: one column per level, centred keeps only the paths through the node", () => {
  const index = chain.linkIndex(chainLists());
  const roots = [{ key: "x", label: "X", color: "#333", children: [], cards: chainLists()[0].items }];
  const steps = chain.chainSteps("via:Interface", [["DataObject"]], "Application");
  const whole = chain.buildSankeyChain(roots, { steps, index });
  assert.deepEqual(whole.columns, [1, 3, 2, 1]);
  const onA = chain.centerSankey(whole, "c:a");
  assert.deepEqual(onA.nodes.map((n) => n.name).sort(), ["b:x", "c:a", "l1:i1", "l2:d"]);
  const onData = chain.centerSankey(whole, "l2:d");
  assert.deepEqual(onData.columns, [1, 2, 2, 1]);
  assert.equal(chain.centerSankey(whole, "nothing"), null);
});

const grid = await import(pathToFileURL(join(dir, "grid.js")));
const network = await import(pathToFileURL(join(dir, "network.js")));

test("grid: a card with two values sits in each cell, not set only on demand", () => {
  const gctx = { ...ctx, schema: [{ fields: [{ key: "kind", type: "single_select", options: [{ key: "b" }, { key: "a" }] }] }] };
  const items = [
    card("x", { attributes: { kind: "a" }, relations: [{ related_type: "Org", related_id: "o1", related_name: "Sales" }, { related_type: "Org", related_id: "o2", related_name: "Finance" }] }),
    card("y", { attributes: { kind: "b" }, relations: [{ related_type: "Org", related_id: "o1", related_name: "Sales" }] }),
    card("z"),
  ];
  const g = grid.buildGrid(items, { rows: "rel:Org", cols: "attr:kind", ctx: gctx });
  assert.deepEqual(g.rows.map((r) => r.label), ["Finance", "Sales"]);
  assert.deepEqual(g.cols.map((c) => c.key), ["b", "a"]);
  assert.equal(g.cells.get("o1|a")[0].id, "x");
  assert.equal(g.places.get("x").size, 2);
  assert.equal(g.left, 1);
  const all = grid.buildGrid(items, { rows: "rel:Org", cols: "attr:kind", ctx: gctx, showEmpty: true });
  assert.equal(all.left, 0);
  assert.ok(grid.gridCsv(g, { rowLabel: "Org" }).startsWith("Org,b,a\n"));
  assert.equal(grid.gridCsv({ rows: [{ key: "r", label: "=cmd" }], cols: [], cells: new Map() }).split("\n")[1], "'=cmd");
});

test("network: two linked groups are found, hubs and lone cards counted apart", () => {
  const rel = (to, type = "Application") => to.map((related_id) => ({ related_type: type, related_id, related_name: related_id }));
  const items = [
    card("a1", { relations: rel(["a2", "a3"]) }), card("a2", { relations: rel(["a3"]) }), card("a3", { relations: rel(["b1"]) }),
    card("b1", { relations: rel(["b2", "b3"]) }), card("b2", { relations: rel(["b3"]) }), card("b3"), card("alone"),
    card("hub", { relations: rel(["a1", "a2", "a3", "b1", "b2", "b3"]) }),
  ];
  const index = chain.linkIndex([{ type: "Application", items }]);
  const net = network.buildNetwork(index, { viewIds: new Set(items.map((c) => c.id)), hubs: 5 });
  assert.deepEqual(net.removed, ["hub"]);
  assert.equal(net.lonely, 1);
  const groupOf = (id) => net.nodes.find((n) => n.id === id).group;
  assert.equal(groupOf("a1"), groupOf("a2"));
  assert.notEqual(groupOf("a1"), groupOf("b1"));
  assert.equal(net.groups.length, 2);
  assert.ok(net.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)));
  assert.deepEqual(network.shortestPath(net.neighbours, "a1", "b2"), ["a1", "a3", "b1", "b2"]);
  assert.equal(network.within(net.neighbours, "a1", 1).size, 3);
  const score = network.bridges(3, [[0, 1], [1, 2]]);
  assert.deepEqual(score, [0, 1, 0]);
  const again = network.buildNetwork(index, { viewIds: new Set(items.map((c) => c.id)), hubs: 5 });
  assert.deepEqual(again.nodes.map((n) => [n.x, n.y]), net.nodes.map((n) => [n.x, n.y]));
});
