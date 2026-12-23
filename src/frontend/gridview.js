// The cross grid on screen: a table whose cells hold the cards. A click on a
// card selects it and marks all its places; a double click opens it. A click
// on a row or column title keeps only that row or column.

import { textOn } from "./layout.js";

const { React, mui, MaterialSymbol } = window.TurboEA.sdk;
const h = React.createElement;

const HEAD = 180;

function Title({ entry, active, onClick, t, vertical }) {
  return h(mui.ButtonBase, {
    onClick,
    "aria-pressed": active,
    title: t(active ? "gridShowAll" : "gridOnlyThis"),
    sx: {
      display: "flex", alignItems: "center", gap: 0.75, width: "100%", textAlign: "start", justifyContent: "flex-start",
      px: 1, py: 0.75, borderRadius: 1, typography: "body2", fontWeight: 600,
      bgcolor: active ? "action.selected" : "transparent", "&:hover": { bgcolor: "action.hover" },
      ...(vertical ? { minHeight: "100%" } : {}),
    },
  },
    entry.color && h(mui.Box, { component: "span", sx: { width: 10, height: 10, borderRadius: "50%", bgcolor: entry.color, flex: "none" } }),
    h(mui.Box, { component: "span", sx: { flex: 1, minWidth: 0, overflowWrap: "anywhere" } }, entry.label),
    h(mui.Box, { component: "span", sx: { color: "text.secondary", fontWeight: 400 } }, entry.total),
    active && h(MaterialSymbol, { icon: "filter_alt", size: 16 }));
}

export function GridView({ grid, count, look, selected, onSelect, onOpen, inPage, t }) {
  const [only, setOnly] = React.useState(null);
  // Other rows or columns: what was kept may no longer exist.
  React.useEffect(() => setOnly(null), [grid]);
  const { palette } = mui.useTheme();
  const rows = only?.axis === "row" ? grid.rows.filter((row) => row.key === only.key) : grid.rows;
  const cols = only?.axis === "col" ? grid.cols.filter((col) => col.key === only.key) : grid.cols;
  const mine = selected ? grid.places.get(selected) : null;
  const toggle = (axis, key) => setOnly((old) => (old?.axis === axis && old.key === key ? null : { axis, key }));

  if (!grid.rows.length || !grid.cols.length) {
    return h(mui.Box, { sx: { py: 8, display: "grid", placeItems: "center" } }, h(mui.Typography, { color: "text.secondary" }, t("nothing")));
  }
  const cell = (row, col) => {
    const key = `${row.key}|${col.key}`;
    const list = grid.cells.get(key) || [];
    const marked = mine?.has(key);
    if (count) {
      const share = list.length / (grid.max || 1);
      return h("td", { key: col.key, "data-cell": key },
        list.length > 0 && h(mui.Box, {
          sx: {
            m: 0.25, height: 40, borderRadius: 1, display: "grid", placeItems: "center", fontWeight: 600,
            bgcolor: `color-mix(in srgb, ${palette.primary.main} ${Math.round(10 + 75 * share)}%, transparent)`,
            color: share > 0.5 ? palette.primary.contrastText : "text.primary",
          },
        }, list.length));
    }
    return h("td", { key: col.key, "data-cell": key },
      h(mui.Box, {
        sx: {
          display: "flex", flexWrap: "wrap", gap: 0.5, p: 0.5, maxHeight: 220, overflow: "auto", borderRadius: 1,
          outline: marked ? `2px solid ${palette.primary.main}` : "none",
        },
      }, list.map((card) => {
        const color = look(card).color || palette.grey[500];
        const isIt = card.id === selected;
        return h(mui.ButtonBase, {
          key: card.id,
          "data-card": card.id,
          onClick: (event) => {
            event.stopPropagation();
            onSelect(isIt ? null : { id: card.id, name: card.name, isCard: true });
          },
          onDoubleClick: () => onOpen(card.id),
          title: card.name,
          sx: {
            px: 0.75, py: 0.25, borderRadius: 1, typography: "caption", lineHeight: 1.4, maxWidth: 200,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block",
            bgcolor: color, color: textOn(color),
            opacity: selected && !isIt ? 0.45 : 1,
            boxShadow: isIt ? `0 0 0 2px ${palette.text.primary}` : "none",
          },
        }, card.name);
      })));
  };

  return h(mui.Box, {
    "data-testid": "panorama-grid",
    onClick: () => selected && onSelect(null),
    sx: {
      overflow: "auto", maxHeight: inPage ? "75vh" : "100%", flex: inPage ? undefined : 1, minHeight: 0,
      border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper",
      "& table": { borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" },
      "& th, & td": { borderBottom: 1, borderRight: 1, borderColor: "divider", verticalAlign: "top", p: 0 },
      "& thead th": { position: "sticky", top: 0, zIndex: 2, bgcolor: "background.paper", minWidth: 140 },
      "& tbody th": { position: "sticky", insetInlineStart: 0, zIndex: 1, bgcolor: "background.paper", width: HEAD, minWidth: HEAD },
      "& thead th:first-of-type": { insetInlineStart: 0, zIndex: 3 },
    },
  },
    h("table", null,
      h("thead", null, h("tr", null,
        h("th", { scope: "col" }),
        cols.map((col) => h("th", { key: col.key, scope: "col" },
          h(Title, { entry: col, active: only?.axis === "col", onClick: () => toggle("col", col.key), t }))))),
      h("tbody", null, rows.map((row) => h("tr", { key: row.key },
        h("th", { scope: "row" }, h(Title, { entry: row, active: only?.axis === "row", onClick: () => toggle("row", row.key), t, vertical: true })),
        cols.map((col) => cell(row, col)))))));
}
