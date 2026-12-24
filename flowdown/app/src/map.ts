import type { Report, Verdict } from "@flowdown/checker";
import { short } from "./dom.ts";
import { BOX, layOut } from "./layout.ts";

const COLORS: Record<Verdict | "root", { fill: string; line: string }> = {
  root: { fill: "#e4ebf8", line: "#2f4f8f" },
  broken: { fill: "#fbe3e3", line: "#a32020" },
  not_stated: { fill: "#fbeec2", line: "#8a6a00" },
  kept: { fill: "#dcefe2", line: "#17502f" },
  out_of_scope: { fill: "#eef0f4", line: "#7a8295" },
};

function svg(tag: string, attributes: Record<string, string | number>, text = ""): SVGElement {
  const made = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  made.textContent = text;
  return made;
}

/** Draw the chain. Colors are set on the shapes, so the map looks the same in the downloaded report. */
export function drawMap(report: Report): SVGElement {
  const { boxes, width, height } = layOut(report);
  const label = `Supplier map. ${[...boxes.values()].map((box) => `${short(box.name)}: ${box.status}`).join(". ")}.`;
  const map = svg("svg", { viewBox: `0 0 ${width} ${height}`, width, height, role: "img", "aria-label": label, "font-family": "system-ui, sans-serif" });

  for (const link of report.links) {
    const from = boxes.get(link.from)!;
    const to = boxes.get(link.to)!;
    const [x1, y1, x2, y2] = [from.x + BOX.width, from.y + BOX.height / 2, to.x, to.y + BOX.height / 2];
    const line = link.inScope ? "#3a4152" : "#9aa1b1";
    map.append(
      svg("path", {
        d: `M${x1} ${y1} C${x1 + 45} ${y1} ${x2 - 45} ${y2} ${x2 - 8} ${y2}`,
        fill: "none", stroke: line, "stroke-width": 2, ...(link.inScope ? {} : { "stroke-dasharray": "5 5" }),
      }),
      svg("path", { d: `M${x2} ${y2} l-9 -5 v10 z`, fill: line }),
    );
  }
  for (const box of boxes.values()) {
    const { fill, line } = COLORS[box.verdict ?? "root"];
    const name = short(box.name);
    const group = svg("g", {});
    group.append(
      svg("title", {}, `${name} (${box.site})`),
      svg("rect", { x: box.x, y: box.y, width: BOX.width, height: BOX.height, rx: 8, fill, stroke: line, "stroke-width": 2 }),
      svg("text", { x: box.x + 14, y: box.y + 27, "font-size": 15, "font-weight": 600, fill: "#22302c" }, name.length > 22 ? `${name.slice(0, 21)}…` : name),
      svg("text", { x: box.x + 14, y: box.y + 48, "font-size": 13, fill: "#22302c" }, box.status),
    );
    map.append(group);
  }
  return map;
}
