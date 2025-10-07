// Shared types used across tree normalization and layout logic.
import type {
  GenericNode,
  OrgChartProps,
  NormalizeOptions,
  TreeNode,
  LayoutMap,
} from "./types";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Convert incoming props into the internal TreeNode representation.
export function toTreeNodes(input: OrgChartProps): TreeNode[] {
  if ("nodes" in input && input.nodes) {
    const coerce = (node: GenericNode): TreeNode => ({
      id: String(node.id),
      label: node.label,
      children: (node.children ?? []).map(coerce),
    });
    return input.nodes.map(coerce);
  }

  const { data, normalize } = input as {
    data: unknown;
    normalize: NormalizeOptions;
  };

  const idKey = normalize.idKey ?? "id";
  const preferredLabelKeys = [normalize.labelKey, "label", "name", "title"];

  const getAtPath = (obj: unknown, path?: string[]) =>
    (path ?? []).reduce<unknown>((acc, key) => {
      if (isRecord(acc) && key in acc) {
        return acc[key];
      }
      return undefined;
    }, obj);

  const rootSource =
    normalize.rootPath && normalize.rootPath.length
      ? getAtPath(data, normalize.rootPath)
      : data;

  const roots: unknown[] = Array.isArray(rootSource)
    ? rootSource
    : rootSource != null
    ? [rootSource]
    : [];

  const build = (node: unknown, depth: number): TreeNode => {
    const record: UnknownRecord = isRecord(node) ? node : {};

    const idPrefixCandidate =
      normalize.childKeys?.[depth] ?? normalize.childrenKey ?? "node";
    const sanitizedPrefix = String(idPrefixCandidate).replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );
    const fallbackPrefix = sanitizedPrefix.length ? sanitizedPrefix : "node";

    const rawId =
      record[idKey] ??
      record.id ??
      `${fallbackPrefix}-${Math.random().toString(36).slice(2, 8)}`;

    const labelValue = preferredLabelKeys.reduce<unknown | undefined>(
      (acc, key) => {
        if (acc !== undefined) return acc;
        if (!key) return acc;
        return record[key];
      },
      undefined
    );

    const childKeyCandidates = [
      normalize.childKeys?.[depth],
      normalize.childrenKey,
      "children",
    ];

    let rawChildren: unknown[] = [];
    for (const key of childKeyCandidates) {
      if (!key) continue;
      const value = record[key];
      if (Array.isArray(value)) {
        rawChildren = value;
        break;
      }
    }

    return {
      id: String(rawId),
      label: String(
        labelValue ?? record.label ?? record.name ?? `Node ${String(rawId)}`
      ),
      children: rawChildren.map((child) => build(child, depth + 1)),
    };
  };

  return roots.map((root) => build(root, 0));
}

// Lay out the tree vertically, returning absolute coordinates for every node.
export function layoutForestVertical(forest: TreeNode[], dx = 220, dy = 120) {
  const pos: LayoutMap = {};
  let cursor = 0;

  const dfs = (node: TreeNode, depth: number): number => {
    if (!node.children.length) {
      const xIndex = cursor++;
      pos[node.id] = { x: xIndex * dx, y: depth * dy };
      return xIndex;
    }
    const childColumns = node.children.map((child) => dfs(child, depth + 1));
    const min = Math.min(...childColumns);
    const max = Math.max(...childColumns);
    const xIndex = (min + max) / 2;
    pos[node.id] = { x: xIndex * dx, y: depth * dy };
    return xIndex;
  };

  forest.forEach((node) => dfs(node, 0));

  const all = Object.values(pos);
  const width = (all.length ? Math.max(...all.map((p) => p.x)) : 0) + dx;
  const height = (all.length ? Math.max(...all.map((p) => p.y)) : 0) + dy;

  return { pos, width, height, dx, dy };
}

// Sample data stresses the renderer with mixed labeling, multiple roots, and depth.
export const sampleData = {
  tree: [
    {
      id: "org-root",
      label: "Root Cluster",
      region: "Global",
      children: [
        {
          id: "org-alpha",
          label: "Division Alpha",
          owners: ["Alice", "Noah"],
          children: [
            {
              id: "org-alpha-1",
              label: "Program Alpha-1",
              budget: 2_500_000,
              children: [
                {
                  id: "org-alpha-1a",
                  title: "Squad A",
                  lead: "Grace",
                  children: [
                    { id: "org-alpha-1a-i", name: "Pod A-i" },
                    { id: "org-alpha-1a-ii", name: "Pod A-ii" },
                  ],
                },
                {
                  id: "org-alpha-1b",
                  name: "Squad B",
                  children: [
                    {
                      id: "org-alpha-1b-i",
                      label: "Pod B-i",
                      children: [
                        { label: "Stream B-i-a" },
                        { label: "Stream B-i-b" },
                      ],
                    },
                    { id: "org-alpha-1b-ii", label: "Pod B-ii" },
                  ],
                },
              ],
            },
            {
              id: "org-alpha-2",
              label: "Program Alpha-2",
              children: [
                { id: "org-alpha-2a", label: "Initiative A" },
                { id: "org-alpha-2b", label: "Initiative B" },
                {
                  id: "org-alpha-2c",
                  label: "Initiative C",
                  children: [
                    { label: "Workstream C-1" },
                    { label: "Workstream C-2" },
                    { label: "Workstream C-3" },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "org-beta",
          label: "Division Beta",
          children: [
            {
              id: "org-beta-1",
              title: "Program Beta-1",
              children: [
                {
                  id: "org-beta-1a",
                  label: "Squad X",
                  children: [
                    { id: "org-beta-1a-i", label: "Pod X-i" },
                    { id: "org-beta-1a-ii", label: "Pod X-ii" },
                  ],
                },
                {
                  id: "org-beta-1b",
                  label: "Squad Y",
                  children: [
                    { id: "org-beta-1b-i", label: "Pod Y-i" },
                    {
                      id: "org-beta-1b-ii",
                      label: "Pod Y-ii",
                      children: [
                        { id: "org-beta-1b-ii-a", label: "Stream Y-ii-a" },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              id: "org-beta-2",
              label: "Program Beta-2",
              children: [
                { id: "org-beta-2a", label: "Initiative X" },
                { id: "org-beta-2b", name: "Initiative Y" },
                {
                  id: "org-beta-2c",
                  label: "Initiative Z",
                  children: [
                    { id: "org-beta-2c-a", label: "Stream Z-a" },
                    { id: "org-beta-2c-b", label: "Stream Z-b" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "org-ecosystem",
      label: "Partner Ecosystem",
      children: [
        {
          id: "org-ecosystem-1",
          label: "Partner Tier 1",
          children: [
            { id: "org-ecosystem-1a", label: "Partner A" },
            {
              id: "org-ecosystem-1b",
              label: "Partner B",
              children: [
                { id: "org-ecosystem-1b-a", title: "Joint Venture B-1" },
                {
                  id: "org-ecosystem-1b-b",
                  name: "Joint Venture B-2",
                  children: [{ label: "Workstream JV-B2" }],
                },
              ],
            },
          ],
        },
        {
          id: "org-ecosystem-2",
          label: "Partner Tier 2",
          children: [
            {
              id: "org-ecosystem-2a",
              title: "Partner C",
              children: [
                { id: "org-ecosystem-2a-1", label: "Program C-1" },
                {
                  id: "org-ecosystem-2a-2",
                  label: "Program C-2",
                  children: [
                    { id: "org-ecosystem-2a-2a", label: "Workstream C-2a" },
                    { id: "org-ecosystem-2a-2b", label: "Workstream C-2b" },
                    { id: "org-ecosystem-2a-2c", label: "Workstream C-2c" },
                  ],
                },
              ],
            },
            { id: "org-ecosystem-2b", label: "Partner D" },
            {
              id: "org-ecosystem-2c",
              label: "Partner E",
              children: [
                { label: "Initiative E-1" },
                { label: "Initiative E-2" },
              ],
            },
          ],
        },
      ],
    },
  ],
};

// Default normalization aligns with the sample data structure above.
export const defaultNormalize: NormalizeOptions = {
  rootPath: ["tree"],
  childrenKey: "children",
  labelKey: "label",
  idKey: "id",
};
