import type { ReactNode } from "react";

// Minimal node shape accepted directly by the org chart component.
export type GenericNode = {
  id: string | number;
  label: string;
  children?: GenericNode[];
};

// Options control how arbitrary data transforms into a uniform tree.
export type NormalizeOptions = {
  rootPath?: string[];
  childKeys?: string[];
  childrenKey?: string;
  labelKey?: string;
  idKey?: string;
};

// Canonical tree node used internally by the visualization.
export type TreeNode = { id: string; label: string; children: TreeNode[] };

// Pan offset coordinates for the chart.
export type Pos = { x: number; y: number };

// Lookup map from node id to its layout coordinates.
export type LayoutMap = Record<string, Pos>;

// Optional toolbar copy customizations.
export type OrgChartToolbarLabels = {
  searchPlaceholder: string;
  zoomIn: string;
  zoomOut: string;
  reset: string;
};

// Toolbar behavior and appearance overrides.
export type OrgChartToolbarOptions = {
  showSearch?: boolean;
  showZoomControls?: boolean;
  showReset?: boolean;
  labels?: Partial<OrgChartToolbarLabels>;
  searchIcon?: ReactNode;
};

// Class name overrides for each piece of the chart.
export type OrgChartClassNames = {
  container?: string;
  toolbar?: {
    root?: string;
    searchWrapper?: string;
    searchInput?: string;
    searchIcon?: string;
    controls?: string;
    button?: string;
    zoomValue?: string;
  };
  canvas?: {
    wrapper?: string;
    inner?: string;
    svg?: string;
  };
  nodes?: {
    wrapper?: string;
    root?: string;
    child?: string;
    highlight?: string;
  };
  edges?: {
    path?: string;
  };
};

// Runtime information passed to custom node renderers.
export type NodeRendererContext = {
  node: TreeNode;
  depth: number;
  isVisible: boolean;
  isRoot: boolean;
  query: string;
  defaultNode: ReactNode;
  classNames: {
    wrapper: string;
    root: string;
    child: string;
    highlight: string;
  };
};

// Signature for user-supplied node renderer.
export type NodeRenderer = (context: NodeRendererContext) => ReactNode;

// Collection of render overrides supported by the chart.
export type OrgChartRenderers = {
  node?: NodeRenderer;
};

// Optional layout spacing overrides.
export type OrgChartLayoutSpacing = {
  dx?: number;
  dy?: number;
};

type OrgChartSource =
  | { nodes: GenericNode[]; data?: never; normalize?: never }
  | { data: unknown; normalize: NormalizeOptions; nodes?: never };

// Public props accepted by the org chart component.
export type OrgChartProps = OrgChartSource & {
  classNames?: OrgChartClassNames;
  toolbarOptions?: OrgChartToolbarOptions;
  renderers?: OrgChartRenderers;
  mergeClassNames?: boolean;
  layoutSpacing?: OrgChartLayoutSpacing;
};
