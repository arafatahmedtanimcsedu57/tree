// React type helpers describe the handlers without pulling in full React runtime twice.
import type { MouseEventHandler, TouchEventHandler } from "react";

// Layout-derived types link props to coordinate maps from the tree utilities.
import type { LayoutMap, Pos, TreeNode, NodeRenderer } from "./types";
// Edges and Nodes draw the underlying SVG connections and positioned boxes.
import { Edges, Nodes } from "./TreeNodes";

const cx = (...values: (string | undefined | null | false)[]) =>
  values.filter(Boolean).join(" ");

// Props declare the data, layout metadata, and gesture callbacks the canvas requires.
type ChartCanvasProps = {
  forest: TreeNode[];
  pos: LayoutMap;
  width: number;
  height: number;
  spacing: { dx: number; dy: number };
  zoom: number;
  pan: Pos;
  dragging: boolean;
  filteredIds: Set<string>;
  query: string;
  classNames: {
    wrapper: string;
    inner: string;
    svg: string;
  };
  nodeClassNames: {
    wrapper: string;
    root: string;
    child: string;
    highlight: string;
  };
  pathClassName: string;
  renderNode?: NodeRenderer;
  onMouseDown: MouseEventHandler<HTMLDivElement>;
  onMouseMove: MouseEventHandler<HTMLDivElement>;
  onMouseUp: MouseEventHandler<HTMLDivElement>;
  onMouseLeave: MouseEventHandler<HTMLDivElement>;
  onTouchStart: TouchEventHandler<HTMLDivElement>;
  onTouchMove: TouchEventHandler<HTMLDivElement>;
  onTouchEnd: TouchEventHandler<HTMLDivElement>;
};

// ChartCanvas renders the interactive viewport that users drag and zoom around.
export function ChartCanvas({
  forest,
  pos,
  width,
  height,
  spacing,
  zoom,
  pan,
  dragging,
  filteredIds,
  query,
  classNames,
  nodeClassNames,
  pathClassName,
  renderNode,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
}: ChartCanvasProps) {
  return (
    <div
      className={cx(
        classNames.wrapper,
        dragging ? "cursor-grabbing" : "cursor-grab"
      )}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div
        className={classNames.inner}
        style={{
          width,
          height,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <svg width={width} height={height} className={classNames.svg}>
          {forest.map((root) => (
            <Edges
              key={root.id}
              node={root}
              pos={pos}
              spacing={spacing}
              pathClassName={pathClassName}
            />
          ))}
        </svg>
        {forest.map((root) => (
          <Nodes
            key={root.id}
            node={root}
            pos={pos}
            filtered={filteredIds}
            depth={0}
            query={query}
            classNames={nodeClassNames}
            renderNode={renderNode}
          />
        ))}
      </div>
    </div>
  );
}
