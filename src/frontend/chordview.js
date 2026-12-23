// The chord view on screen: fitted to the page or the full screen, with zoom
// and pan. Pointing at a card brings its links forward; a click opens it.

import { FONT } from "./layout.js";
import { useRoomBelow } from "./canvas.js";

const { React, mui, MaterialSymbol } = window.TurboEA.sdk;
const h = React.createElement;

const MIN_SCALE = 0.2;
const MAX_SCALE = 8;

export function ChordView({ chord, inPage, onOpen, t, groupsLegend }) {
  const boxRef = React.useRef(null);
  const room = useRoomBelow(boxRef, inPage);
  const [size, setSize] = React.useState(null);
  const [view, setView] = React.useState(null);
  const [hover, setHover] = React.useState(null);
  const [chosen, setChosen] = React.useState(null);
  const drag = React.useRef(null);
  const dragged = React.useRef(false);

  React.useLayoutEffect(() => {
    const box = boxRef.current;
    const read = () => setSize((old) => {
      const next = { width: box.clientWidth, height: box.clientHeight };
      return old && old.width === next.width && old.height === next.height ? old : next;
    });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  React.useEffect(() => setView(null), [chord.width]);
  // A card that left the view is no longer chosen.
  React.useEffect(() => {
    if (chosen && !chord.nodes.some((node) => node.id === chosen)) setChosen(null);
  }, [chord, chosen]);

  const fitted = React.useMemo(() => {
    if (!size || !chord.width) return { k: 1, x: 0, y: 0 };
    const k = Math.min(size.width / chord.width, size.height / chord.height, 2);
    return { k, x: (size.width - chord.width * k) / 2, y: (size.height - chord.height * k) / 2 };
  }, [size, chord.width, chord.height]);
  const current = view || fitted;
  const currentRef = React.useRef(current);
  currentRef.current = current;
  const zoomAt = React.useCallback((factor, px, py) => {
    const { k, x, y } = currentRef.current;
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, k * factor));
    setView({ k: next, x: px - ((px - x) * next) / k, y: py - ((py - y) * next) / k });
  }, []);
  React.useEffect(() => {
    const box = boxRef.current;
    const onWheel = (event) => {
      if (inPage && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = box.getBoundingClientRect();
      const delta = Math.max(-60, Math.min(60, event.deltaY));
      zoomAt(Math.exp(-delta * 0.006), event.clientX - rect.left, event.clientY - rect.top);
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [inPage, zoomAt]);

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    dragged.current = false;
    drag.current = { x: event.clientX, y: event.clientY, from: currentRef.current };
  };
  const onPointerMove = (event) => {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!dragged.current && Math.hypot(dx, dy) < 5) return;
    if (!dragged.current) {
      dragged.current = true;
      boxRef.current.setPointerCapture?.(event.pointerId);
    }
    setView({ k: start.from.k, x: start.from.x + dx, y: start.from.y + dy });
  };
  const endDrag = () => {
    drag.current = null;
  };

  // The chosen card wins over the one pointed at.
  const focus = chosen || hover;
  const near = React.useMemo(() => {
    if (!focus) return null;
    const ids = new Set([focus]);
    for (const r of chord.ribbons) if (r.a === focus || r.b === focus) ids.add(r.a === focus ? r.b : r.a);
    return ids;
  }, [focus, chord.ribbons]);
  const pick = (id) => {
    if (dragged.current) return;
    setChosen(id);
    onOpen(id);
  };

  const center = (factor) => zoomAt(factor, size.width / 2, size.height / 2);
  const button = (icon, title, onClick) =>
    h(mui.Tooltip, { key: icon, title, placement: "left" },
      h(mui.IconButton, { size: "small", onClick, "aria-label": title }, h(MaterialSymbol, { icon, size: 20 })));

  return h(mui.Box, { sx: inPage ? {} : { flex: 1, minHeight: 0, display: "flex", flexDirection: "column" } },
    h(mui.Box, {
      ref: boxRef,
      "data-testid": "panorama-chord",
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClick: (event) => {
        if (!dragged.current && event.target === event.currentTarget.querySelector("svg")) setChosen(null);
      },
      sx: {
        position: "relative", overflow: "hidden", touchAction: "none", userSelect: "none", cursor: "grab",
        ...(inPage ? { height: room } : { flex: 1, minHeight: 0, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1 }),
      },
    },
      h("svg", { width: "100%", height: "100%", style: { display: "block", fontFamily: FONT } },
        h("g", { transform: `translate(${current.x} ${current.y}) scale(${current.k})` },
          h("g", null, chord.ribbons.map((r) => {
            const lit = near && (r.a === focus || r.b === focus);
            return h("path", {
              key: `${r.a}|${r.b}`, d: r.d, fill: r.color,
              fillOpacity: near ? (lit ? 0.85 : 0.06) : 0.5,
              style: { transition: "fill-opacity 120ms" },
            }, h("title", null, r.title));
          })),
          chord.groups.map((g) => h("path", { key: g.key, d: g.d, fill: g.color }, h("title", null, `${g.label} (${g.count})`))),
          chord.nodes.map((node) => h("g", {
            key: node.id,
            "data-card": "chord",
            "aria-label": node.card.name,
            role: "button",
            tabIndex: 0,
            style: { cursor: "pointer", opacity: near && !near.has(node.id) ? 0.3 : 1 },
            onPointerEnter: () => setHover(node.id),
            onPointerLeave: () => setHover((old) => (old === node.id ? null : old)),
            onFocus: () => setHover(node.id),
            onBlur: () => setHover(null),
            onClick: (event) => {
              event.stopPropagation();
              pick(node.id);
            },
            onKeyDown: (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                pick(node.id);
              }
            },
          },
            h("title", null, `${node.card.name} · ${t("linkCount", { n: node.links })}`),
            h("path", { d: node.d, fill: node.color }),
            h("text", {
              x: node.label.x, y: node.label.y, dy: node.label.dy, fontSize: node.label.fontSize,
              fill: node.label.fill, textAnchor: node.label.textAnchor, transform: node.label.transform,
              fontWeight: focus === node.id ? 700 : 400,
            }, node.label.text))),
        )),
      !chord.nodes.length && h(mui.Box, { sx: { position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none" } },
        h(mui.Typography, { color: "text.secondary" }, t("noLinks"))),
      h(mui.Paper, {
        elevation: 2,
        className: "report-actions",
        onPointerDown: (event) => event.stopPropagation(),
        sx: { position: "absolute", right: 10, bottom: 10, display: "flex", flexDirection: "column" },
      },
        button("add", t("zoomIn"), () => center(1.3)),
        button("remove", t("zoomOut"), () => center(1 / 1.3)),
        button("fit_screen", t("fit"), () => setView(null)))),
    h(mui.Box, { sx: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, mt: 1, color: "text.secondary", fontSize: 12 } },
      groupsLegend.map((g) => h(mui.Box, { key: g.key, sx: { display: "flex", alignItems: "center", gap: 0.75 } },
        h(mui.Box, { sx: { width: 12, height: 12, borderRadius: "3px", bgcolor: g.color } }), `${g.label} (${g.count})`)),
      chord.hidden > 0 && h(mui.Box, { sx: { ml: "auto", fontStyle: "italic" } }, t("unlinkedHidden", { n: chord.hidden }))));
}
