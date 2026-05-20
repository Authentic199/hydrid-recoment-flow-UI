// graph.js — SVG flow renderer + token animation + pan/zoom.
// Public: window.Graph.render(flowKey), animate(), step(), reset(), setSpeed(x)

(function () {
  "use strict";
  const SVG_NS = "http://www.w3.org/2000/svg";

  let currentFlow = null;
  let edgeOrder = [];
  let stepIdx = 0;
  let animTimer = null;
  let speed = 1.0;
  let pan = { x: 0, y: 0, scale: 1 };
  let dragging = null;

  function el(tag, attrs = {}, children = []) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    for (const c of children) node.appendChild(c);
    return node;
  }

  function easeInOut(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function topoSort(flow) {
    const ids = flow.nodes.map(n => n.id);
    const indeg = Object.fromEntries(ids.map(i => [i, 0]));
    const adj = Object.fromEntries(ids.map(i => [i, []]));
    for (const e of flow.edges) {
      if (!(e.from in adj)) continue;
      adj[e.from].push(e);
      indeg[e.to] = (indeg[e.to] ?? 0) + 1;
    }
    const queue = ids.filter(i => indeg[i] === 0);
    const order = [];
    const visited = new Set();
    while (queue.length) {
      const cur = queue.shift();
      for (const e of (adj[cur] || [])) {
        const key = `${e.from}->${e.to}`;
        if (!visited.has(key)) {
          order.push(e);
          visited.add(key);
        }
        indeg[e.to]--;
        if (indeg[e.to] === 0) queue.push(e.to);
      }
    }
    if (order.length < flow.edges.length) {
      flow.edges.forEach(e => {
        const key = `${e.from}->${e.to}`;
        if (!visited.has(key)) order.push(e);
      });
    }
    return order;
  }

  function nodeCenter(node) {
    return { cx: node.x + node.w / 2, cy: node.y + node.h / 2 };
  }

  function edgePath(fromNode, toNode) {
    const a = nodeCenter(fromNode);
    const b = nodeCenter(toNode);
    const dx = b.cx - a.cx, dy = b.cy - a.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist, uy = dy / dist;
    const sx = a.cx + ux * (fromNode.w / 2);
    const sy = a.cy + uy * (fromNode.h / 2);
    const ex = b.cx - ux * (toNode.w / 2 + 4);
    const ey = b.cy - uy * (toNode.h / 2 + 4);
    const mx = (sx + ex) / 2, my = (sy + ey) / 2 - dist * 0.05;
    return { d: `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`, mx, my };
  }

  function renderSubgraphs(layer, flow) {
    if (!flow.subgraphs) return;
    for (const sg of flow.subgraphs) {
      const rect = el("rect", { class: "subgraph-rect", x: sg.x, y: sg.y, width: sg.w, height: sg.h });
      const lbl = el("text", { class: "subgraph-label", x: sg.x + 12, y: sg.y + 22 });
      lbl.textContent = sg.label;
      layer.appendChild(rect);
      layer.appendChild(lbl);
    }
  }

  function renderEdges(layer, flow, nodeMap) {
    for (const e of flow.edges) {
      const from = nodeMap[e.from], to = nodeMap[e.to];
      if (!from || !to) continue;
      const { d, mx, my } = edgePath(from, to);
      const path = el("path", {
        class: "edge-path" + (e.dashed ? " flow-cold" : ""),
        d,
        "data-from": e.from,
        "data-to": e.to,
      });
      layer.appendChild(path);
      if (e.label) {
        const labelText = String(e.label);
        const padX = 6, padY = 3;
        const charW = 5.6;
        const w = Math.max(18, labelText.length * charW + padX * 2);
        const h = 14;
        const rect = el("rect", {
          class: "edge-label-bg",
          x: mx - w / 2,
          y: my - 10 - padY,
          width: w,
          height: h,
          rx: 3,
          ry: 3,
        });
        const lbl = el("text", {
          class: "edge-label",
          x: mx,
          y: my - 4,
          "text-anchor": "middle",
        });
        lbl.textContent = labelText;
        layer.appendChild(rect);
        layer.appendChild(lbl);
      }
    }
  }

  function renderNodes(layer, flow) {
    for (const n of flow.nodes) {
      const g = el("g", { class: `node-group group-${n.group}`, "data-id": n.id });
      g.appendChild(el("rect", {
        class: "node-rect",
        x: n.x, y: n.y, width: n.w, height: n.h,
        rx: 11, ry: 11,
      }));
      g.appendChild(el("rect", {
        class: "node-accent",
        x: n.x, y: n.y, width: n.w, height: 3,
      }));
      const eyebrow = el("text", { class: "node-eyebrow", x: n.x + 13, y: n.y + 18 });
      eyebrow.textContent = (n.eyebrow || n.group || "").toUpperCase();
      g.appendChild(eyebrow);
      const label = el("text", { class: "node-label", x: n.x + 13, y: n.y + 36 });
      label.textContent = n.label;
      g.appendChild(label);
      if (n.sub) {
        const sub = el("text", { class: "node-sub", x: n.x + 13, y: n.y + 51 });
        sub.textContent = n.sub;
        g.appendChild(sub);
      }
      g.addEventListener("click", () => {
        if (window.Panel && window.Panel.show) window.Panel.show(n.id);
      });
      g.addEventListener("mouseenter", () => highlightNeighbours(n.id, true));
      g.addEventListener("mouseleave", () => highlightNeighbours(n.id, false));
      layer.appendChild(g);
    }
  }

  function highlightNeighbours(nodeId, on) {
    const flow = currentFlow;
    if (!flow) return;
    const related = new Set([nodeId]);
    for (const e of flow.edges) {
      if (e.from === nodeId) related.add(e.to);
      if (e.to === nodeId) related.add(e.from);
    }
    document.querySelectorAll(".node-group").forEach(g => {
      if (!on) g.classList.remove("dim");
      else if (!related.has(g.dataset.id)) g.classList.add("dim");
    });
  }

  function applyPan() {
    const layers = ["layer-edges", "layer-nodes", "layer-token"];
    const transform = `translate(${pan.x}, ${pan.y}) scale(${pan.scale})`;
    for (const id of layers) {
      const node = document.getElementById(id);
      if (node) node.setAttribute("transform", transform);
    }
  }

  function bindPanZoom() {
    const wrap = document.getElementById("canvas-wrap");
    if (!wrap) return;
    wrap.addEventListener("mousedown", (e) => {
      if (e.target.closest(".node-group")) return;
      dragging = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      pan.x = dragging.px + (e.clientX - dragging.x);
      pan.y = dragging.py + (e.clientY - dragging.y);
      applyPan();
    });
    window.addEventListener("mouseup", () => { dragging = null; });
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      pan.scale = Math.max(0.4, Math.min(2.5, pan.scale * factor));
      applyPan();
    }, { passive: false });
  }

  function clearActive() {
    document.querySelectorAll(".node-group.active").forEach(g => g.classList.remove("active"));
    document.querySelectorAll(".edge-path.active").forEach(p => p.classList.remove("active"));
    const tokenLayer = document.getElementById("layer-token");
    if (tokenLayer) tokenLayer.innerHTML = "";
  }

  function animateOneEdge(edge, durationMs) {
    return new Promise((resolve) => {
      const flow = currentFlow;
      if (!flow) return resolve();
      const path = document.querySelector(`.edge-path[data-from='${edge.from}'][data-to='${edge.to}']`);
      if (!path) return resolve();
      path.classList.add("active");
      const len = path.getTotalLength();
      const tokenLayer = document.getElementById("layer-token");

      const comet = el("g", { class: "token-comet" });
      const trail = el("ellipse", { class: "token-trail", cx: 0, cy: 0, rx: 20, ry: 5 });
      const core = el("circle", { class: "token-core", cx: 0, cy: 0, r: 5 });
      comet.appendChild(trail);
      comet.appendChild(core);
      tokenLayer.appendChild(comet);

      const start = performance.now();
      const fromGroup = document.querySelector(`.node-group[data-id='${edge.from}']`);
      const toGroup = document.querySelector(`.node-group[data-id='${edge.to}']`);
      if (fromGroup) fromGroup.classList.add("active");

      function tangentDeg(s) {
        const eps = Math.max(0.5, len * 0.01);
        const a = path.getPointAtLength(Math.max(0, s - eps));
        const b = path.getPointAtLength(Math.min(len, s + eps));
        return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      }

      function tick(now) {
        const raw = Math.min(1, (now - start) / durationMs);
        const t = easeInOut(raw);
        const s = t * len;
        const pt = path.getPointAtLength(s);
        const deg = tangentDeg(s);
        core.setAttribute("cx", pt.x);
        core.setAttribute("cy", pt.y);
        trail.setAttribute("cx", pt.x);
        trail.setAttribute("cy", pt.y);
        trail.setAttribute("transform", `rotate(${deg} ${pt.x} ${pt.y})`);
        if (raw < 1) requestAnimationFrame(tick);
        else {
          comet.remove();
          if (toGroup) toGroup.classList.add("active");
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });
  }

  async function animate() {
    if (animTimer) return;
    if (!currentFlow) return;
    if (stepIdx >= edgeOrder.length) reset();
    animTimer = true;
    while (stepIdx < edgeOrder.length && animTimer) {
      const edge = edgeOrder[stepIdx];
      await animateOneEdge(edge, 800 / speed);
      stepIdx++;
      updateAnimStatus();
    }
    animTimer = null;
  }

  async function step() {
    if (!currentFlow) return;
    if (stepIdx >= edgeOrder.length) reset();
    const edge = edgeOrder[stepIdx];
    if (!edge) return;
    await animateOneEdge(edge, 800 / speed);
    stepIdx++;
    updateAnimStatus();
  }

  function reset() {
    animTimer = null;
    stepIdx = 0;
    clearActive();
    updateAnimStatus();
  }

  function setSpeed(s) { speed = Number(s) || 1.0; }

  function renderLegend(flow) {
    const elx = document.getElementById("flow-legend");
    if (!elx) return;
    const groups = [...new Set(flow.nodes.map(n => n.group))];
    const labelMap = {
      IN: "Inputs", CB: "Content-Based", EMB: "Embedding", CF: "Collab Filter",
      EVAL: "Eval", BOOT: "Boot", HOT: "Hot path", DEC: "Branch",
      OUTPUT: "Output (M1.7)",
    };
    elx.innerHTML = `<strong>${flow.label}</strong> · ` +
      groups.map(g => `<span><span class="swatch group-${g}-sw"></span>${labelMap[g] || g}</span>`).join(" · ") +
      ` <em class="muted">— Click 1 node để xem chi tiết, ▶ Play để chạy animation</em>`;
    const styleEl = document.getElementById("legend-style") || (() => {
      const s = document.createElement("style"); s.id = "legend-style"; document.head.appendChild(s); return s;
    })();
    const colors = {
      IN: "#6db5ff", CB: "#7aa58c", EMB: "#ffd166", CF: "#d68d56",
      EVAL: "#a04030", BOOT: "#6db5ff", HOT: "#7aa58c", DEC: "#d68d56",
      OUTPUT: "#2b2118",
    };
    styleEl.textContent = groups.map(g => `.group-${g}-sw{ background: ${colors[g] || "#999"}; }`).join("\n");
  }

  function updateAnimStatus() {
    const elx = document.getElementById("anim-status");
    if (!elx) return;
    if (!currentFlow) { elx.textContent = "step — / —"; return; }
    elx.textContent = `step ${stepIdx} / ${edgeOrder.length}`;
  }

  function render(flowKey) {
    if (!window.M16 || !window.M16.graph) return;
    currentFlow = window.M16.graph[flowKey];
    if (!currentFlow) return;
    window.M16.state.currentFlow = flowKey;

    const nodeMap = Object.fromEntries(currentFlow.nodes.map(n => [n.id, n]));
    const edgesLayer = document.getElementById("layer-edges");
    const nodesLayer = document.getElementById("layer-nodes");
    const tokenLayer = document.getElementById("layer-token");
    if (!edgesLayer || !nodesLayer || !tokenLayer) return;

    edgesLayer.innerHTML = "";
    nodesLayer.innerHTML = "";
    tokenLayer.innerHTML = "";
    renderSubgraphs(edgesLayer, currentFlow);
    renderEdges(edgesLayer, currentFlow, nodeMap);
    renderNodes(nodesLayer, currentFlow);

    edgeOrder = topoSort(currentFlow);
    stepIdx = 0;
    pan = { x: 0, y: 0, scale: 1 };
    applyPan();
    renderLegend(currentFlow);
    updateAnimStatus();
  }

  bindPanZoom();
  window.Graph = { render, animate, step, reset, setSpeed };
})();
