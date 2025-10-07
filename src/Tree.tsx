// React hooks drive memoization, refs, and state for the chart container.
import { useMemo, useRef, useState } from "react";
// Type-only imports describe event handler contracts without bundling React twice.
import type { MouseEventHandler, TouchEventHandler } from "react";

// Tree utilities provide default data, layout math, and normalization helpers.
import {
  defaultNormalize,
  layoutForestVertical,
  sampleData,
  toTreeNodes,
} from "./components/org-chart/tree-utils";
// Visual subcomponents render the toolbar controls and the zoomable canvas.
import { ChartCanvas } from "./components/org-chart/ChartCanvas";
import { ChartToolbar } from "./components/org-chart/ChartToolbar";
// Shared types document the shape of intermediate data and public props.
import type {
  OrgChartClassNames,
  OrgChartProps,
  OrgChartToolbarLabels,
  OrgChartToolbarOptions,
  Pos,
  TreeNode,
} from "./components/org-chart/types";

// Re-exporting types keeps the external API identical to the original module.
export type {
  GenericNode,
  NormalizeOptions,
  OrgChartClassNames,
  OrgChartLayoutSpacing,
  OrgChartProps,
  OrgChartRenderers,
  OrgChartToolbarLabels,
  OrgChartToolbarOptions,
  NodeRenderer,
  TreeNode,
} from "./components/org-chart/types";

// DragSnapshot stores gesture state so panning calculations stay consistent.
type DragSnapshot = {
  startX: number;
  startY: number;
  panX: number;
  panY: number;
};

// Helper to join class names without introducing extra whitespace.
const cx = (...values: (string | undefined | null | false)[]) =>
  values.filter(Boolean).join(" ");

// Fully-resolved class name map applied throughout the UI.
type ResolvedClassNames = {
  container: string;
  toolbar: {
    root: string;
    searchWrapper: string;
    searchInput: string;
    searchIcon: string;
    controls: string;
    button: string;
    zoomValue: string;
  };
  canvas: {
    wrapper: string;
    inner: string;
    svg: string;
  };
  nodes: {
    wrapper: string;
    root: string;
    child: string;
    highlight: string;
  };
  edges: {
    path: string;
  };
};

const DEFAULT_CLASS_NAMES: ResolvedClassNames = {
  container:
    "w-full h-[70vh] border rounded-lg p-3 flex flex-col gap-2 select-none",
  toolbar: {
    root: "flex items-center gap-2",
    searchWrapper: "relative w-full max-w-md",
    searchInput:
      "w-full rounded-md border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary",
    searchIcon:
      "absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 opacity-60",
    controls: "ml-auto flex items-center gap-2 text-sm",
    button: "rounded-md border px-2 py-1",
    zoomValue: "w-14 text-center",
  },
  canvas: {
    wrapper: "relative flex-1 overflow-hidden bg-muted/30 rounded",
    inner: "absolute left-0 top-0 origin-top-left",
    svg: "absolute left-0 top-0",
  },
  nodes: {
    wrapper: "absolute",
    root: "min-w-[160px] max-w-[220px] px-3 py-2 rounded-md border text-center shadow bg-green-500 text-white border-green-600",
    child:
      "min-w-[160px] max-w-[220px] px-3 py-2 rounded-md border text-center shadow bg-blue-500 text-white border-blue-600",
    highlight: "bg-yellow-200 text-black px-0.5 rounded",
  },
  edges: {
    path: "stroke-gray-400",
  },
};

const DEFAULT_TOOLBAR_LABELS: OrgChartToolbarLabels = {
  searchPlaceholder: "Search titles…",
  zoomIn: "+",
  zoomOut: "-",
  reset: "Reset",
};

const apply = (merge: boolean, base: string, override?: string) =>
  merge ? cx(base, override) : override ?? base;

const resolveClassNames = (
  overrides: OrgChartClassNames | undefined,
  merge: boolean
): ResolvedClassNames => ({
  container: apply(merge, DEFAULT_CLASS_NAMES.container, overrides?.container),
  toolbar: {
    root: apply(merge, DEFAULT_CLASS_NAMES.toolbar.root, overrides?.toolbar?.root),
    searchWrapper: apply(
      merge,
      DEFAULT_CLASS_NAMES.toolbar.searchWrapper,
      overrides?.toolbar?.searchWrapper
    ),
    searchInput: apply(
      merge,
      DEFAULT_CLASS_NAMES.toolbar.searchInput,
      overrides?.toolbar?.searchInput
    ),
    searchIcon: apply(
      merge,
      DEFAULT_CLASS_NAMES.toolbar.searchIcon,
      overrides?.toolbar?.searchIcon
    ),
    controls: apply(
      merge,
      DEFAULT_CLASS_NAMES.toolbar.controls,
      overrides?.toolbar?.controls
    ),
    button: apply(merge, DEFAULT_CLASS_NAMES.toolbar.button, overrides?.toolbar?.button),
    zoomValue: apply(
      merge,
      DEFAULT_CLASS_NAMES.toolbar.zoomValue,
      overrides?.toolbar?.zoomValue
    ),
  },
  canvas: {
    wrapper: apply(merge, DEFAULT_CLASS_NAMES.canvas.wrapper, overrides?.canvas?.wrapper),
    inner: apply(merge, DEFAULT_CLASS_NAMES.canvas.inner, overrides?.canvas?.inner),
    svg: apply(merge, DEFAULT_CLASS_NAMES.canvas.svg, overrides?.canvas?.svg),
  },
  nodes: {
    wrapper: apply(merge, DEFAULT_CLASS_NAMES.nodes.wrapper, overrides?.nodes?.wrapper),
    root: apply(merge, DEFAULT_CLASS_NAMES.nodes.root, overrides?.nodes?.root),
    child: apply(merge, DEFAULT_CLASS_NAMES.nodes.child, overrides?.nodes?.child),
    highlight: apply(
      merge,
      DEFAULT_CLASS_NAMES.nodes.highlight,
      overrides?.nodes?.highlight
    ),
  },
  edges: {
    path: apply(merge, DEFAULT_CLASS_NAMES.edges.path, overrides?.edges?.path),
  },
});

const resolveToolbarOptions = (
  options: OrgChartToolbarOptions | undefined
): {
  showSearch: boolean;
  showZoomControls: boolean;
  showReset: boolean;
  labels: OrgChartToolbarLabels;
  searchIcon?: OrgChartToolbarOptions["searchIcon"];
} => ({
  showSearch: options?.showSearch ?? true,
  showZoomControls: options?.showZoomControls ?? true,
  showReset: options?.showReset ?? true,
  labels: {
    searchPlaceholder:
      options?.labels?.searchPlaceholder ?? DEFAULT_TOOLBAR_LABELS.searchPlaceholder,
    zoomIn: options?.labels?.zoomIn ?? DEFAULT_TOOLBAR_LABELS.zoomIn,
    zoomOut: options?.labels?.zoomOut ?? DEFAULT_TOOLBAR_LABELS.zoomOut,
    reset: options?.labels?.reset ?? DEFAULT_TOOLBAR_LABELS.reset,
  },
  searchIcon: options?.searchIcon,
});

// Main org chart component converts input data, manages state, and renders UI.
export default function OrganizationOrgChart(props: Partial<OrgChartProps> = {}) {
  const mergeClassNames = props.mergeClassNames ?? true;
  const classNames = useMemo(
    () => resolveClassNames(props.classNames, mergeClassNames),
    [props.classNames, mergeClassNames]
  );
  const toolbarConfig = useMemo(
    () => resolveToolbarOptions(props.toolbarOptions),
    [props.toolbarOptions]
  );

  const spacingDx = props.layoutSpacing?.dx ?? 220;
  const spacingDy = props.layoutSpacing?.dy ?? 120;

  // Build a normalized tree once per relevant prop change, falling back to sample data.
  const forest: TreeNode[] = useMemo(() => {
    if (props.nodes && props.nodes.length)
      return toTreeNodes({ nodes: props.nodes });
    if (props.data && props.normalize)
      return toTreeNodes({ data: props.data, normalize: props.normalize });
    return toTreeNodes({ data: sampleData, normalize: defaultNormalize });
  }, [props.data, props.normalize, props.nodes]);

  // Layout the forest into x/y coordinates any time the tree structure shifts.
  const { pos, width, height } = useMemo(
    () => layoutForestVertical(forest, spacingDx, spacingDy),
    [forest, spacingDx, spacingDy]
  );

  // Search query filters visible nodes based on label matches.
  const [query, setQuery] = useState("");
  // Zoom drives the scale applied to the pan-able canvas.
  const [zoom, setZoom] = useState(1);
  // Pan offsets capture x/y translation in pixels.
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  // Dragging toggles the grab cursor and shortcuts motion updates.
  const [dragging, setDragging] = useState(false);
  // dragRef keeps the starting drag snapshot across move events.
  const dragRef = useRef<DragSnapshot | null>(null);

  // filteredIds precalculates which nodes should stay fully visible during search.
  const filteredIds = useMemo(() => {
    if (!query.trim()) return new Set<string>(Object.keys(pos));
    const match = new Set<string>();
    const walk = (node: TreeNode, ancestors: string[]) => {
      const isHit = node.label.toLowerCase().includes(query.toLowerCase());
      const nextAnc = [...ancestors, node.id];
      if (isHit) nextAnc.forEach((id) => match.add(id));
      node.children.forEach((child) => walk(child, nextAnc));
    };
    forest.forEach((node) => walk(node, []));
    return match.size ? match : new Set<string>();
  }, [forest, pos, query]);

  // startMouseDrag captures the cursor position and current pan when dragging begins.
  const startMouseDrag: MouseEventHandler<HTMLDivElement> = (event) => {
    setDragging(true);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  // onMouseMove converts pointer deltas into updated pan offsets.
  const onMouseMove: MouseEventHandler<HTMLDivElement> = (event) => {
    if (!dragging || !dragRef.current) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    setPan({ x: dragRef.current.panX + dx, y: dragRef.current.panY + dy });
  };

  // endDrag resets flags and clears the snapshot when the gesture stops.
  const endDrag = () => {
    setDragging(false);
    dragRef.current = null;
  };

  // onMouseUp finalizes mouse drags.
  const onMouseUp: MouseEventHandler<HTMLDivElement> = () => {
    endDrag();
  };

  // onMouseLeave ensures drag state resets if the pointer leaves the canvas.
  const onMouseLeave: MouseEventHandler<HTMLDivElement> = () => {
    endDrag();
  };

  // onTouchStart mirrors the mouse handler but reads from the first touch point.
  const onTouchStart: TouchEventHandler<HTMLDivElement> = (event) => {
    const touch = event.touches[0];
    setDragging(true);
    dragRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  // onTouchMove updates pan while a touch drag is active.
  const onTouchMove: TouchEventHandler<HTMLDivElement> = (event) => {
    if (!dragging || !dragRef.current) return;
    const touch = event.touches[0];
    const dx = touch.clientX - dragRef.current.startX;
    const dy = touch.clientY - dragRef.current.startY;
    setPan({ x: dragRef.current.panX + dx, y: dragRef.current.panY + dy });
  };

  // onTouchEnd clears drag state once the touch sequence ends.
  const onTouchEnd: TouchEventHandler<HTMLDivElement> = () => {
    endDrag();
  };

  // resetView snaps zoom and pan back to defaults.
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // zoomIn increments scale but clamps to a max so text stays readable.
  const zoomIn = () =>
    setZoom((value) => Math.min(2, +(value + 0.1).toFixed(2)));
  // zoomOut decrements scale but keeps the canvas from becoming unusably small.
  const zoomOut = () =>
    setZoom((value) => Math.max(0.5, +(value - 0.1).toFixed(2)));

  const nodeRenderer = props.renderers?.node;

  return (
    <div className={classNames.container}>
      <ChartToolbar
        query={query}
        onQueryChange={setQuery}
        zoom={zoom}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
        classNames={classNames.toolbar}
        showSearch={toolbarConfig.showSearch}
        showZoomControls={toolbarConfig.showZoomControls}
        showReset={toolbarConfig.showReset}
        labels={toolbarConfig.labels}
        searchIcon={toolbarConfig.searchIcon}
      />

      <ChartCanvas
        forest={forest}
        pos={pos}
        width={width}
        height={height}
        spacing={{ dx: spacingDx, dy: spacingDy }}
        zoom={zoom}
        pan={pan}
        dragging={dragging}
        filteredIds={filteredIds}
        query={query}
        classNames={classNames.canvas}
        nodeClassNames={classNames.nodes}
        pathClassName={classNames.edges.path}
        renderNode={nodeRenderer}
        onMouseDown={startMouseDrag}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />
    </div>
  );
}
