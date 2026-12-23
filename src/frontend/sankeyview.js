// The Sankey view on screen, drawn by the ECharts that Turbo EA lends to its
// extensions. Pointing at a node brings its flows forward; a click on a card
// opens it.

import { useRoomBelow } from "./canvas.js";

const { React, mui, loadECharts } = window.TurboEA.sdk;
const h = React.createElement;

function useECharts() {
  const [tools, setTools] = React.useState(null);
  React.useEffect(() => {
    let current = true;
    loadECharts().then((loaded) => current && setTools(() => loaded)).catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  return tools;
}

export function SankeyView({ sankey, inPage, onOpen, onChart, t }) {
  const tools = useECharts();
  const boxRef = React.useRef(null);
  const room = useRoomBelow(boxRef, inPage);
  const { palette } = mui.useTheme();
  const tall = Math.max(...sankey.columns, 1) * 18 + 40;
  const names = React.useMemo(() => new Map(sankey.nodes.map((node) => [node.name, node.display])), [sankey]);
  const option = React.useMemo(() => ({
    animation: false,
    tooltip: {
      trigger: "item",
      confine: true,
      formatter: (item) => (item.dataType === "edge"
        ? `${names.get(item.data.source)} → ${names.get(item.data.target)}`
        : `${item.data.display} (${item.value})`),
    },
    series: [{
      type: "sankey",
      left: 8,
      right: 230,
      top: 12,
      bottom: 12,
      nodeGap: 6,
      nodeWidth: 14,
      layoutIterations: 32,
      emphasis: { focus: "adjacency" },
      label: { color: palette.text.primary, fontSize: 11, formatter: (item) => item.data.display },
      lineStyle: { color: "gradient", opacity: 0.3, curveness: 0.5 },
      data: sankey.nodes.map((node) => ({ ...node, itemStyle: { color: node.color, borderColor: node.color } })),
      links: sankey.flows,
    }],
  }), [sankey, names, palette.text.primary]);

  return h(mui.Box, {
    ref: boxRef,
    "data-testid": "panorama-sankey",
    sx: inPage
      ? { height: Math.max(room, Math.min(tall, 4000)), overflow: "auto" }
      : { flex: 1, minHeight: 0, overflow: "auto", bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: 1 },
  },
    !sankey.flows.length
      ? h(mui.Box, { sx: { height: "100%", display: "grid", placeItems: "center" } }, h(mui.Typography, { color: "text.secondary" }, t("nothing")))
      : tools
        ? h(mui.Box, { sx: { height: inPage ? "100%" : Math.max(tall, 300), minHeight: "100%" } },
            h(tools.EChart, {
              option,
              ariaLabel: t("layoutSankey"),
              onInit: onChart,
              onClick: (item) => item.dataType === "node" && item.data.cardId && onOpen(item.data.cardId),
            }))
        : h(mui.LinearProgress, null));
}
