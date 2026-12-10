import { useMemo, useState } from "react";
import { RotateCcw, Copy, Check, MousePointerClick } from "lucide-react";

type NodeShape = "rect" | "round" | "stadium" | "diamond";
type EdgeStyle = "solid" | "dotted" | "thick";

interface DiagramNode {
  id: string;
  label: string;
  shape: NodeShape;
  fill: string;
  stroke: string;
  text: string;
  x: number;
  y: number;
}

interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  style: EdgeStyle;
}

const SWATCHES = [
  { name: "Indigo", fill: "#eef0fb", stroke: "#4f46e5", text: "#312e81" },
  { name: "Teal", fill: "#e6fcf5", stroke: "#0d9488", text: "#115e59" },
  { name: "Amber", fill: "#fff7ed", stroke: "#d97706", text: "#78350f" },
  { name: "Rose", fill: "#fff1f2", stroke: "#e11d48", text: "#881337" },
  { name: "Slate", fill: "#f1f5f9", stroke: "#475569", text: "#0f172a" },
];

const INITIAL_NODES: DiagramNode[] = [
  {
    id: "A",
    label: "Write .md",
    shape: "stadium",
    fill: "#eef0fb",
    stroke: "#4f46e5",
    text: "#312e81",
    x: 84,
    y: 120,
  },
  {
    id: "B",
    label: "Click Shape",
    shape: "round",
    fill: "#e6fcf5",
    stroke: "#0d9488",
    text: "#115e59",
    x: 312,
    y: 120,
  },
  {
    id: "C",
    label: "Valid Mermaid?",
    shape: "diamond",
    fill: "#fff7ed",
    stroke: "#d97706",
    text: "#78350f",
    x: 548,
    y: 120,
  },
  {
    id: "D",
    label: "Save Clean Code",
    shape: "rect",
    fill: "#fff1f2",
    stroke: "#e11d48",
    text: "#881337",
    x: 786,
    y: 120,
  },
];

const INITIAL_EDGES: DiagramEdge[] = [
  { id: "e0", from: "A", to: "B", label: "Visual view", style: "solid" },
  { id: "e1", from: "B", to: "C", label: "Validate", style: "solid" },
  { id: "e2", from: "C", to: "D", label: "Keep", style: "thick" },
];

const DIAGRAM_GROUPS = [
  {
    name: "Processes & Structure (11)",
    items: [
      "Flowchart",
      "Sequence",
      "State",
      "Class",
      "Entity Relationship",
      "Use Case",
      "Requirement",
      "Architecture",
      "C4",
      "Block",
      "Swimlane",
    ],
  },
  {
    name: "Planning (5)",
    items: ["Gantt", "Timeline", "Kanban", "User Journey", "Git Branches"],
  },
  {
    name: "Ideas & Trees (3)",
    items: ["Mind Map", "Tree View", "Fishbone"],
  },
  {
    name: "Charts (7)",
    items: ["Pie", "XY (Bar & Line)", "Quadrant", "Radar", "Sankey", "Treemap", "Venn (code)"],
  },
];

function formatNodeSyntax(n: DiagramNode): string {
  const safe = n.label.replace(/"/g, "'");
  if (n.shape === "stadium") return `${n.id}(["${safe}"])`;
  if (n.shape === "round") return `${n.id}("${safe}")`;
  if (n.shape === "diamond") return `${n.id}{"${safe}"}`;
  return `${n.id}["${safe}"]`;
}

function formatEdgeArrow(e: DiagramEdge): string {
  const lbl = e.label.trim();
  if (e.style === "dotted") return lbl ? `-. "${lbl}" .->` : `-.->`;
  if (e.style === "thick") return lbl ? `== "${lbl}" ==>` : `==>`;
  return lbl ? `-- "${lbl}" -->` : `-->`;
}

export default function DiagramStudio() {
  const [nodes, setNodes] = useState<DiagramNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<DiagramEdge[]>(INITIAL_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("B");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState(0);
  const [copied, setCopied] = useState(false);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) ?? null;

  const mermaidCode = useMemo(() => {
    const lines = ["flowchart LR"];
    for (const n of nodes) {
      lines.push(`  ${formatNodeSyntax(n)}`);
    }
    for (const e of edges) {
      lines.push(`  ${e.from} ${formatEdgeArrow(e)} ${e.to}`);
    }
    for (const n of nodes) {
      lines.push(`  style ${n.id} fill:${n.fill},stroke:${n.stroke},color:${n.text}`);
    }
    return lines.join("\n");
  }, [nodes, edges]);

  const updateNode = (id: string, patch: Partial<DiagramNode>) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const updateEdge = (id: string, patch: Partial<DiagramEdge>) => {
    setEdges((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const reset = () => {
    setNodes(INITIAL_NODES);
    setEdges(INITIAL_EDGES);
    setSelectedNodeId("B");
    setSelectedEdgeId(null);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(`\`\`\`mermaid\n${mermaidCode}\n\`\`\``);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div className="diagram-studio">
      <div className="diagram-canvas-card">
        <div className="diagram-toolbar">
          <div className="diagram-hint">
            <MousePointerClick size={14} />
            <span>Click any shape or arrow below — edits write directly to standard Mermaid code</span>
          </div>
          <button type="button" className="btn-ghost-sm" onClick={reset}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="diagram-stage">
          <svg
            viewBox="0 0 874 240"
            className="diagram-svg"
            role="img"
            aria-label="Interactive Mermaid flowchart editor"
          >
            <defs>
              <marker
                id="mf-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="currentColor" />
              </marker>
            </defs>

            {/* Edges */}
            {edges.map((edge) => {
              const from = nodes.find((n) => n.id === edge.from)!;
              const to = nodes.find((n) => n.id === edge.to)!;
              const x1 = from.x + (from.shape === "diamond" ? 66 : 68);
              const x2 = to.x - (to.shape === "diamond" ? 70 : 72);
              const midX = (x1 + x2) / 2;
              const isSelected = selectedEdgeId === edge.id;
              return (
                <g
                  key={edge.id}
                  className={`dg-edge ${isSelected ? "is-selected" : ""}`}
                  onClick={() => {
                    setSelectedEdgeId(edge.id);
                    setSelectedNodeId(null);
                  }}
                >
                  <line
                    x1={x1}
                    y1={from.y}
                    x2={x2}
                    y2={to.y}
                    stroke="transparent"
                    strokeWidth={22}
                  />
                  <line
                    x1={x1}
                    y1={from.y}
                    x2={x2}
                    y2={to.y}
                    stroke="currentColor"
                    strokeWidth={edge.style === "thick" ? 3.2 : 1.9}
                    strokeDasharray={edge.style === "dotted" ? "5 5" : undefined}
                    markerEnd="url(#mf-arrow)"
                  />
                  {edge.label && (
                    <g transform={`translate(${midX}, ${from.y - 18})`}>
                      <rect
                        x={-36}
                        y={-11}
                        width={72}
                        height={22}
                        rx={11}
                        className="dg-edge-pill"
                      />
                      <text textAnchor="middle" dy="4" className="dg-edge-label">
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className={`dg-node ${isSelected ? "is-selected" : ""}`}
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    setSelectedEdgeId(null);
                  }}
                >
                  {isSelected && (
                    <rect
                      x={-75}
                      y={-40}
                      width={150}
                      height={80}
                      rx={18}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      opacity={0.75}
                    />
                  )}

                  {node.shape === "rect" && (
                    <rect
                      x={-66}
                      y={-28}
                      width={132}
                      height={56}
                      rx={4}
                      fill={node.fill}
                      stroke={node.stroke}
                      strokeWidth={2.2}
                    />
                  )}
                  {node.shape === "round" && (
                    <rect
                      x={-66}
                      y={-28}
                      width={132}
                      height={56}
                      rx={14}
                      fill={node.fill}
                      stroke={node.stroke}
                      strokeWidth={2.2}
                    />
                  )}
                  {node.shape === "stadium" && (
                    <rect
                      x={-66}
                      y={-28}
                      width={132}
                      height={56}
                      rx={28}
                      fill={node.fill}
                      stroke={node.stroke}
                      strokeWidth={2.2}
                    />
                  )}
                  {node.shape === "diamond" && (
                    <polygon
                      points="0,-42 70,0 0,42 -70,0"
                      fill={node.fill}
                      stroke={node.stroke}
                      strokeWidth={2.2}
                    />
                  )}

                  <text
                    textAnchor="middle"
                    dy="5"
                    fill={node.text}
                    fontSize="13"
                    fontWeight="600"
                    fontFamily="var(--font-ui)"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Floating Inspector Popover */}
          <div className="dg-inspector">
            {selectedNode ? (
              <>
                <div className="dg-inspector-group">
                  <label htmlFor="dg-node-label">Shape text</label>
                  <input
                    id="dg-node-label"
                    type="text"
                    value={selectedNode.label}
                    maxLength={22}
                    onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
                  />
                </div>

                <div className="dg-inspector-group">
                  <span>Geometry</span>
                  <div className="dg-shape-row">
                    {(
                      [
                        ["rect", "Box"],
                        ["round", "Round"],
                        ["stadium", "Pill"],
                        ["diamond", "Decision"],
                      ] as [NodeShape, string][]
                    ).map(([sh, lbl]) => (
                      <button
                        key={sh}
                        type="button"
                        className={selectedNode.shape === sh ? "is-active" : ""}
                        onClick={() => updateNode(selectedNode.id, { shape: sh })}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dg-inspector-group">
                  <span>Palette</span>
                  <div className="dg-swatch-row">
                    {SWATCHES.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        title={sw.name}
                        className={`dg-swatch ${selectedNode.stroke === sw.stroke ? "is-active" : ""}`}
                        style={{ backgroundColor: sw.fill, borderColor: sw.stroke }}
                        onClick={() =>
                          updateNode(selectedNode.id, {
                            fill: sw.fill,
                            stroke: sw.stroke,
                            text: sw.text,
                          })
                        }
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : selectedEdge ? (
              <>
                <div className="dg-inspector-group">
                  <label htmlFor="dg-edge-label">Connector label</label>
                  <input
                    id="dg-edge-label"
                    type="text"
                    value={selectedEdge.label}
                    maxLength={16}
                    onChange={(e) => updateEdge(selectedEdge.id, { label: e.target.value })}
                  />
                </div>
                <div className="dg-inspector-group">
                  <span>Line style</span>
                  <div className="dg-shape-row">
                    {(
                      [
                        ["solid", "Solid"],
                        ["dotted", "Dotted"],
                        ["thick", "Thick"],
                      ] as [EdgeStyle, string][]
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        className={selectedEdge.style === st ? "is-active" : ""}
                        onClick={() => updateEdge(selectedEdge.id, { style: st })}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="dg-empty">Select a shape or arrow to edit it.</p>
            )}
          </div>
        </div>

        {/* Live Mermaid Output */}
        <div className="dg-code-drawer">
          <div className="dg-code-head">
            <span>Generated Mermaid block (standard GitHub-compatible syntax)</span>
            <button type="button" className="btn-ghost-sm" onClick={copyCode}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy block"}
            </button>
          </div>
          <pre className="dg-code-pre">
            <code>{`\`\`\`mermaid\n${mermaidCode}\n\`\`\``}</code>
          </pre>
        </div>
      </div>

      {/* All 26 Mermaid Types Directory */}
      <div className="dg-directory">
        <div className="dg-dir-tabs" role="tablist">
          {DIAGRAM_GROUPS.map((g, idx) => (
            <button
              key={g.name}
              type="button"
              role="tab"
              aria-selected={activeGroup === idx}
              className={activeGroup === idx ? "is-active" : ""}
              onClick={() => setActiveGroup(idx)}
            >
              {g.name}
            </button>
          ))}
        </div>
        <div className="dg-dir-pills">
          {DIAGRAM_GROUPS[activeGroup].items.map((item) => (
            <span key={item} className="dg-dir-pill">
              {item}
            </span>
          ))}
        </div>
        <p className="dg-dir-footnote">
          Supports Dagre (curved) and ELK (orthogonal) layouts, offline Font Awesome icons (
          <code>fa:fa-car</code>), custom front-matter themes, and 1-click SVG export.
        </p>
      </div>
    </div>
  );
}
