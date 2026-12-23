// The network on screen, in SVG with zoom and pan. Pointing at a card brings
// its links forward; a click selects it, a double click opens it.

import { ZoomStage } from "./chordview.js";

const { React, mui } = window.TurboEA.sdk;
const h = React.createElement;

const MARGIN = 60;

/**
 * `colorOf(node)` and `sizeOf(node)` draw each card; `lit` (a Set of ids, or
 * null) keeps those cards bright and dims the others; `path` (ids) is drawn
 * as a thick line; `labels` (a Set of ids) are the names written.
 */
export function NetworkView({ net, inPage, colorOf, sizeOf, lit, path, selected, labels, onSelect, onOpen, t }) {
  const [hover, setHover] = React.useState(null);
  const { palette } = mui.useTheme();
  const box = React.useMemo(() => {
    if (!net.nodes.length) return { x: 0, y: 0, width: 400, height: 300 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of net.nodes) {
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x);
      maxY = Math.max(maxY, node.y);
    }
    return { x: minX - MARGIN, y: minY - MARGIN, width: maxX - minX + 2 * MARGIN, height: maxY - minY + 2 * MARGIN };
  }, [net]);
  const onPath = React.useMemo(() => {
    const pairs = new Set();
    for (let i = 1; i < (path || []).length; i += 1) pairs.add([path[i - 1], path[i]].sort().join("|"));
    return pairs;
  }, [path]);
  // Pointing at a card: it and its neighbours, over what is lit already.
  const near = React.useMemo(() => {
    if (!hover || !net.neighbours.has(hover)) return null;
    return new Set([hover, ...net.neighbours.get(hover)]);
  }, [hover, net]);
  const bright = near || lit;
  const dim = (id) => !!bright && !bright.has(id);
  const X = (node) => node.x - box.x;
  const Y = (node) => node.y - box.y;
  const pick = (node) => onSelect({ id: node.id, name: node.name, isCard: true });

  return h(ZoomStage, {
    width: box.width, height: box.height, inPage, t, testId: "panorama-network", onClear: () => onSelect(null),
    overlay: !net.nodes.length && h(mui.Box, { sx: { position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none" } },
      h(mui.Typography, { color: "text.secondary" }, t("noLinks"))),
  },
    h("g", { stroke: palette.text.secondary, strokeLinecap: "round" }, net.edges.map(([a, b]) => {
      const from = net.nodes[a];
      const to = net.nodes[b];
      const onIt = onPath.has([from.id, to.id].sort().join("|"));
      const faded = dim(from.id) || dim(to.id);
      return h("line", {
        key: `${a}|${b}`, x1: X(from), y1: Y(from), x2: X(to), y2: Y(to),
        stroke: onIt ? palette.primary.main : undefined,
        strokeWidth: onIt ? 4 : 1,
        strokeOpacity: onIt ? 1 : faded ? 0.04 : bright ? 0.7 : 0.35,
      });
    })),
    net.nodes.map((node) => {
      const faded = dim(node.id);
      const chosen = node.id === selected;
      const r = sizeOf(node) / 2;
      const named = chosen || node.id === hover || (!faded && labels.has(node.id));
      return h("g", {
        key: node.id,
        "data-node": node.id,
        role: "button",
        tabIndex: 0,
        "aria-label": node.name,
        style: { cursor: "pointer", opacity: faded ? 0.15 : 1, transition: "opacity 120ms" },
        onPointerEnter: () => setHover(node.id),
        onPointerLeave: () => setHover((old) => (old === node.id ? null : old)),
        onFocus: () => setHover(node.id),
        onBlur: () => setHover(null),
        onClick: (event) => {
          event.stopPropagation();
          pick(node);
        },
        onDoubleClick: (event) => {
          event.stopPropagation();
          onOpen(node.id);
        },
        onKeyDown: (event) => {
          if (event.key === " ") {
            event.preventDefault();
            pick(node);
          } else if (event.key === "Enter") {
            event.preventDefault();
            onOpen(node.id);
          }
        },
      },
        h("title", null, `${node.name} · ${node.typeLabel} · ${t("linkCount", { n: node.links })}`),
        h("circle", {
          cx: X(node), cy: Y(node), r,
          fill: colorOf(node),
          stroke: chosen ? palette.text.primary : palette.background.paper,
          strokeWidth: chosen ? 3 : 1,
        }),
        named && h("text", {
          x: X(node), y: Y(node) + r + 12, textAnchor: "middle", fontSize: 11,
          fill: palette.text.primary, fontWeight: chosen ? 700 : 400,
          stroke: palette.background.paper, strokeWidth: 3, paintOrder: "stroke",
        }, node.name));
    }));
}
