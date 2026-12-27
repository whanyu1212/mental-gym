import type { TeachingStep } from './types';

export type NodeVisualState =
  | 'default'
  | 'active'
  | 'visited'
  | 'confirmed'
  | 'discard'
  | 'compare'
  | 'write'
  | 'muted';

export interface StatItem {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'easy' | 'info' | 'hard' | 'medium';
}

/* ---------- 1. Binary Tree Engine ---------- */

export interface TreeNodeDef {
  id: string;
  label: string;
  x: number; // 0..100 SVG viewBox X
  y: number; // 0..72 SVG viewBox Y
}

export interface TreeEdgeDef {
  from: string;
  to: string;
  dashed?: boolean;
}

export interface TreeStep extends TeachingStep {
  stats: StatItem[];
  nodeStates?: Record<string, NodeVisualState>;
  nodeLabels?: Record<string, string>; // override label (e.g. Invert / Delete / Insert)
  nodeBadges?: Record<string, string>; // tiny badge above/below node (e.g. "h=2", "root", "LCA")
  hiddenNodes?: string[];
  activeEdges?: string[]; // `${from}->${to}`
  auxLabel?: string;
  auxItems?: { text: string; tone?: 'default' | 'active' | 'confirmed' | 'discard' }[];
}

export interface TreeAnimSpec {
  kind: 'tree';
  id: string;
  title: string;
  caption?: string;
  nodes: TreeNodeDef[];
  edges: TreeEdgeDef[];
  steps: TreeStep[];
}

/* ---------- 2. Stack / Queue Sequence Engine ---------- */

export interface StackStep extends TeachingStep {
  stats: StatItem[];
  inputStates?: Record<number, NodeVisualState>;
  activeInput?: number;
  stackLabel?: string;
  stack: { text: string; tone?: 'default' | 'top' | 'confirmed' | 'discard' }[];
  stack2Label?: string;
  stack2?: { text: string; tone?: 'default' | 'top' | 'confirmed' | 'discard' }[];
  outputLabel?: string;
  output?: { text: string; tone?: 'default' | 'active' | 'confirmed' }[];
}

export interface StackAnimSpec {
  kind: 'stack';
  id: string;
  title: string;
  caption?: string;
  inputLabel?: string;
  input: (string | number)[];
  mode?: 'cells' | 'bars';
  steps: StackStep[];
}

/* ---------- 3. Linked List Engine ---------- */

export interface LLNodeItem {
  val: string;
  state?: NodeVisualState;
  pointers?: string[];
  sub?: string;
  cutAfter?: boolean;
}

export interface LLStep extends TeachingStep {
  stats: StatItem[];
  laneLabel?: string;
  nodes: LLNodeItem[];
  cycleTo?: number | null; // draws SVG back-edge from last node to index cycleTo
  cycleLabel?: string;
  secondLaneLabel?: string;
  secondNodes?: LLNodeItem[];
  auxLabel?: string;
  auxItems?: { text: string; tone?: 'default' | 'active' | 'confirmed' | 'discard' }[];
}

export interface LinkedListAnimSpec {
  kind: 'linked-list';
  id: string;
  title: string;
  caption?: string;
  steps: LLStep[];
}

/* ---------- 4. Array / Binary Search / Window / Prefix Engine ---------- */

export interface ArrayStep extends TeachingStep {
  stats: StatItem[];
  values?: (string | number)[]; // optional override if array mutates in-place
  cellStates?: Record<number, NodeVisualState>;
  pointers?: Record<string, number>; // e.g. { L: 0, M: 2, R: 5 }
  window?: [number, number] | null; // inclusive highlighted range
  windowTone?: 'info' | 'easy' | 'hard';
  row2Label?: string;
  row2?: (string | number)[];
  row2States?: Record<number, NodeVisualState>;
  auxLabel?: string;
  auxItems?: { text: string; tone?: 'default' | 'active' | 'confirmed' | 'discard' }[];
}

export interface ArrayAnimSpec {
  kind: 'array';
  id: string;
  title: string;
  caption?: string;
  arrayLabel?: string;
  values: (string | number)[];
  indexLabels?: string[];
  steps: ArrayStep[];
}

export type NoteAnimSpec = TreeAnimSpec | StackAnimSpec | LinkedListAnimSpec | ArrayAnimSpec;
