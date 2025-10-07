// useMemo memoizes the text splitting logic so highlight rendering is efficient.
import { useMemo } from "react";
// Framer Motion animates node opacity and scale transitions.
import { motion } from "framer-motion";

// Layout map and node types describe positional data computed upstream.
import type { LayoutMap, TreeNode, NodeRenderer } from "./types";

// Constants keep math for node dimensions centralized.
const NODE_WIDTH = 160;
const MAX_NODE_HEIGHT = 80; // approximate visual height for connector placement

// BoxProps define the inputs needed to render an individual node card.
type BoxProps = {
  label: string;
  highlight: string;
  className: string;
  highlightClassName: string;
};

// Box renders a colored card with optional highlight marks inside the label.
export function Box({
  label,
  highlight,
  className,
  highlightClassName,
}: BoxProps) {
  const parts = useMemo(() => {
    if (!highlight) return [label];
    const i = label.toLowerCase().indexOf(highlight.toLowerCase());
    if (i === -1) return [label];
    return [
      label.slice(0, i),
      label.slice(i, i + highlight.length),
      label.slice(i + highlight.length),
    ];
  }, [label, highlight]);

  return (
    <div className={className}>
      <div className="text-xs leading-snug font-medium break-words">
        {parts.length === 3 ? (
          <>
            {parts[0]}
            <mark className={highlightClassName}>{parts[1]}</mark>
            {parts[2]}
          </>
        ) : (
          label
        )}
      </div>
    </div>
  );
}

// Edge renderer needs the node, positional map, and spacing constants.
type EdgesProps = {
  node: TreeNode;
  pos: LayoutMap;
  spacing: { dx: number; dy: number };
  pathClassName: string;
};

// Edges draws orthogonal connectors between a node and each of its children.
export function Edges({ node, pos, spacing, pathClassName }: EdgesProps) {
  const here = pos[node.id];
  if (!here) return null;
  return (
    <g>
      {node.children.map((child) => {
        const there = pos[child.id];
        if (!there) return null;
        const centerXParent = here.x + NODE_WIDTH / 2;
        const centerXChild = there.x + NODE_WIDTH / 2;
        const connectorOffset = Math.min(spacing.dy * 0.5, MAX_NODE_HEIGHT);
        const y1 = here.y + connectorOffset;
        const y2 = there.y;
        return (
          <path
            key={child.id}
            d={`M ${centerXParent} ${y1} V ${
              (y1 + y2) / 2
            } H ${centerXChild} V ${y2}`}
            className={pathClassName}
            strokeWidth={2}
            fill="none"
          />
        );
      })}
      {node.children.map((child) => (
        <Edges
          key={`${child.id}:e`}
          node={child}
          pos={pos}
          spacing={spacing}
          pathClassName={pathClassName}
        />
      ))}
    </g>
  );
}

// NodesProps extend TreeNode rendering with positional data and filter state.
type NodesProps = {
  node: TreeNode;
  pos: LayoutMap;
  filtered: Set<string>;
  depth: number;
  query: string;
  classNames: {
    wrapper: string;
    root: string;
    child: string;
    highlight: string;
  };
  renderNode?: NodeRenderer;
};

// Nodes component recursively renders node cards with animated visibility states.
export function Nodes({
  node,
  pos,
  filtered,
  depth,
  query,
  classNames,
  renderNode,
}: NodesProps) {
  const point = pos[node.id];
  const isVisible = !filtered.size || filtered.has(node.id);
  const isRoot = depth === 0 || depth === 1;

  const defaultContent = (
    <Box
      label={node.label}
      highlight={query}
      className={isRoot ? classNames.root : classNames.child}
      highlightClassName={classNames.highlight}
    />
  );

  const content = renderNode
    ? renderNode({
        node,
        depth,
        isVisible,
        isRoot,
        query,
        defaultNode: defaultContent,
        classNames,
      })
    : defaultContent;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: isVisible ? 1 : 0.25, scale: 1 }}
        transition={{ duration: 0.15 }}
        style={{ left: point.x, top: point.y }}
        className={classNames.wrapper}
      >
        {content}
      </motion.div>
      {node.children.map((child) => (
        <Nodes
          key={child.id}
          node={child}
          pos={pos}
          filtered={filtered}
          depth={depth + 1}
          query={query}
          classNames={classNames}
          renderNode={renderNode}
        />
      ))}
    </>
  );
}
