/**
 * Anchoring: converting between live DOM Ranges and offsets we can persist.
 *
 * A Range points at live DOM nodes, so it cannot be stored. Instead we flatten
 * the note into a single "highlightable text-space" — every text node and
 * atomic `.katex` math expression inside the root, in document order, minus
 * the zones listed in EXCLUDED_SELECTOR — and store character offsets into
 * that space. Because notes are statically rendered markdown, the same note
 * content always produces the same text-space, which makes plain offsets a
 * reliable anchor.
 */

/**
 * Regions users must not highlight into:
 * - `.code-tabs__list`: interactive language-switcher tab buttons.
 *   Note that `.code-tabs__panel` elements (including `[hidden]` panels)
 *   intentionally remain in deterministic document-order text-space so offsets
 *   below a code-tabs group never shift when the user switches languages.
 * - `[data-no-highlight]`: explicit opt-out subtrees.
 *
 * Interactive viz components are excluded by convention rather than by name
 * (see isCustomElement) — dozens of them are embedded across the notes
 * (pattern-viz-modal, pc-viz, mt-viz, ...) and new ones are added regularly, so
 * enumerating each by tag name here would silently miss every future one.
 */
const EXCLUDED_SELECTOR = ".code-tabs__list, [data-no-highlight]";

/**
 * Previous exclusion set, retained solely so stored highlights created before
 * inline code, fenced code blocks, and KaTeX math became highlightable can be
 * migrated losslessly into the current text-space.
 */
const LEGACY_EXCLUDED_SELECTOR = ".katex, pre, code, [data-no-highlight]";

/** Custom elements (hyphenated tag names) manage their own subtree and are
 * excluded on that basis alone, without needing to be named individually. */
function isCustomElement(element: Element): boolean {
  return element.tagName.includes("-");
}

function isExcludedElement(element: Element, selector: string): boolean {
  return element.matches(selector) || isCustomElement(element);
}

/**
 * Canonical text representation of an atomic `.katex` subtree.
 * Prefers the original TeX annotation emitted by rehype-katex so stored
 * snippets stay clean and readable (`.katex-html` reverses fraction order and
 * `.katex-mathml` flattens superscripts/fractions into raw text).
 */
function katexText(element: HTMLElement): string {
  const tex = element
    .querySelector('annotation[encoding="application/x-tex"]')
    ?.textContent?.trim();
  if (tex) return tex;

  return (
    element.querySelector(".katex-html")?.textContent ??
    element.textContent ??
    ""
  ).trim();
}

export type HighlightUnit =
  | { kind: "text"; node: Text; start: number; end: number }
  | {
      kind: "katex";
      element: HTMLElement;
      text: string;
      start: number;
      end: number;
    };

/**
 * Walk `root` in document order, collecting text-node and atomic `.katex`
 * units with their character spans in highlightable text-space.
 */
export function highlightUnits(root: HTMLElement): HighlightUnit[] {
  const units: HighlightUnit[] = [];
  let cursor = 0;

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.nodeValue ?? "";
      if (value.length > 0) {
        units.push({
          kind: "text",
          node: node as Text,
          start: cursor,
          end: cursor + value.length,
        });
        cursor += value.length;
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as HTMLElement;

    if (element !== root) {
      if (isExcludedElement(element, EXCLUDED_SELECTOR)) return;

      if (element.matches(".katex")) {
        const text = katexText(element);
        if (text.length > 0) {
          units.push({
            kind: "katex",
            element,
            text,
            start: cursor,
            end: cursor + text.length,
          });
          cursor += text.length;
        }
        return;
      }
    }

    for (let child = element.firstChild; child; child = child.nextSibling) {
      walk(child);
    }
  };

  walk(root);
  return units;
}

/** Text nodes of `root` in document order, skipping excluded and math zones. */
export function highlightableTextNodes(root: HTMLElement): Text[] {
  const nodes: Text[] = [];
  for (const unit of highlightUnits(root)) {
    if (unit.kind === "text") nodes.push(unit.node);
  }
  return nodes;
}

function joinUnitText(units: HighlightUnit[]): string {
  return units
    .map((unit) =>
      unit.kind === "text" ? (unit.node.nodeValue ?? "") : unit.text
    )
    .join("");
}

/** Full highlightable text of the note, matching the offsets we persist. */
export function highlightableText(root: HTMLElement): string {
  return joinUnitText(highlightUnits(root));
}

function maxNodeOffset(node: Node): number {
  return node.nodeType === Node.TEXT_NODE
    ? (node.nodeValue ?? "").length
    : node.childNodes.length;
}

function isInHiddenSubtree(node: Node, root: HTMLElement): boolean {
  let current: Element | null =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  while (current && current !== root) {
    if (current.hasAttribute("hidden")) return true;
    current = current.parentElement;
  }
  return false;
}

/**
 * Whether `(container, offset)` sits at the leading visual edge of `katexEl`
 * with no visible math characters before it (including positions inside the
 * visually-hidden `.katex-mathml` subtree or at `(katexEl, 1)` right before
 * `.katex-html`). Used to avoid grabbing an entire `.katex` expression when a
 * drag from preceding prose merely ends at the leading edge.
 */
function isAtStartOfKatex(
  katexEl: HTMLElement,
  visualRoot: Element,
  container: Node,
  offset: number
): boolean {
  if (!katexEl.contains(container)) return false;
  if (container === katexEl && offset === 0) return true;

  const doc = katexEl.ownerDocument;
  const clampedOffset = Math.min(offset, maxNodeOffset(container));

  if (visualRoot !== katexEl) {
    const point = doc.createRange();
    point.setStart(container, clampedOffset);
    point.collapse(true);

    const visualStart = doc.createRange();
    visualStart.setStart(visualRoot, 0);
    visualStart.collapse(true);

    if (point.compareBoundaryPoints(point.START_TO_START, visualStart) <= 0) {
      return true;
    }
    if (!visualRoot.contains(container)) return false;
  }

  const probe = doc.createRange();
  probe.setStart(visualRoot, 0);
  probe.setEnd(container, clampedOffset);
  return probe.toString().length === 0;
}

/**
 * Whether `(container, offset)` sits at the trailing visual edge of `katexEl`
 * with no visible math characters after it.
 */
function isAtEndOfKatex(
  katexEl: HTMLElement,
  visualRoot: Element,
  container: Node,
  offset: number
): boolean {
  if (!katexEl.contains(container)) return false;

  const doc = katexEl.ownerDocument;
  const clampedOffset = Math.min(offset, maxNodeOffset(container));

  if (visualRoot !== katexEl) {
    const point = doc.createRange();
    point.setStart(container, clampedOffset);
    point.collapse(true);

    const visualEnd = doc.createRange();
    visualEnd.setStart(visualRoot, visualRoot.childNodes.length);
    visualEnd.collapse(true);

    if (point.compareBoundaryPoints(point.START_TO_START, visualEnd) >= 0) {
      return true;
    }
    if (!visualRoot.contains(container)) return false;
  }

  const probe = doc.createRange();
  probe.setStart(container, clampedOffset);
  probe.setEnd(visualRoot, visualRoot.childNodes.length);
  return probe.toString().length === 0;
}

export interface SerializedRange {
  startOffset: number;
  endOffset: number;
  textSnippet: string;
}

function unitSpanInRange(
  unit: HighlightUnit,
  range: Range,
  unitRange: Range
): [number, number] | null {
  if (unit.kind === "text") {
    const length = unit.end - unit.start;
    const unitStart =
      range.startContainer === unit.node
        ? unit.start + Math.min(range.startOffset, length)
        : unit.start;
    const unitEnd =
      range.endContainer === unit.node
        ? unit.start + Math.min(range.endOffset, length)
        : unit.end;
    return unitEnd > unitStart ? [unitStart, unitEnd] : null;
  }

  const visualRoot = unit.element.querySelector(".katex-html") ?? unit.element;
  const startsBefore =
    range.compareBoundaryPoints(unitRange.START_TO_START, unitRange) < 0;
  if (
    startsBefore &&
    isAtStartOfKatex(
      unit.element,
      visualRoot,
      range.endContainer,
      range.endOffset
    )
  ) {
    return null;
  }

  const endsAfter =
    range.compareBoundaryPoints(unitRange.END_TO_END, unitRange) > 0;
  if (
    endsAfter &&
    isAtEndOfKatex(
      unit.element,
      visualRoot,
      range.startContainer,
      range.startOffset
    )
  ) {
    return null;
  }

  return [unit.start, unit.end];
}

function serializeRangeInternal(
  root: HTMLElement,
  range: Range,
  includeHiddenCodePanels: boolean
): SerializedRange | null {
  if (range.collapsed) return null;

  const units = highlightUnits(root);
  if (units.length === 0) return null;

  const unitRange = root.ownerDocument.createRange();
  let startOffset: number | null = null;
  let endOffset: number | null = null;

  for (const unit of units) {
    if (unit.kind === "text") {
      unitRange.selectNodeContents(unit.node);
    } else {
      unitRange.selectNode(unit.element);
    }

    // range.end <= unit.start: no further units can overlap.
    if (range.compareBoundaryPoints(unitRange.START_TO_END, unitRange) <= 0) {
      break;
    }
    // range.start >= unit.end: unit lies completely before range.
    if (range.compareBoundaryPoints(unitRange.END_TO_START, unitRange) >= 0) {
      continue;
    }

    if (!includeHiddenCodePanels) {
      const unitNode = unit.kind === "text" ? unit.node : unit.element;
      if (isInHiddenSubtree(unitNode, root)) {
        // Never capture or bridge across hidden panels, tabs, or sprints.
        if (startOffset !== null) break;
        continue;
      }
    }

    const span = unitSpanInRange(unit, range, unitRange);
    if (!span) continue;
    if (startOffset === null) startOffset = span[0];
    endOffset = span[1];
  }

  if (startOffset === null || endOffset === null || endOffset <= startOffset) {
    return null;
  }

  const textSnippet = joinUnitText(units).slice(startOffset, endOffset);
  if (textSnippet.trim().length === 0) return null;

  return { startOffset, endOffset, textSnippet };
}

/**
 * Convert a live selection Range into persistable offsets. Intersects `range`
 * directly with highlightable units in document order using
 * `Range.compareBoundaryPoints`, so selections crossing excluded zones or
 * landing on inline/block element boundaries clamp cleanly to the highlightable
 * content inside the range. Returns null when no highlightable non-whitespace
 * content is covered.
 */
export function serializeRange(
  root: HTMLElement,
  range: Range
): SerializedRange | null {
  return serializeRangeInternal(root, range, false);
}

/**
 * The per-node pieces a highlight covers. A highlight spanning several
 * paragraphs yields one piece per text node (because a single <mark> cannot
 * wrap across element boundaries without breaking HTML nesting) plus one
 * atomic piece per `.katex` element.
 */
export type RangePiece =
  | { kind: "text"; node: Text; startOffset: number; endOffset: number }
  | { kind: "katex"; element: HTMLElement };

export function rangePieces(
  root: HTMLElement,
  startOffset: number,
  endOffset: number
): RangePiece[] {
  const pieces: RangePiece[] = [];
  for (const unit of highlightUnits(root)) {
    if (unit.end <= startOffset || unit.start >= endOffset) continue;
    if (unit.kind === "katex") {
      pieces.push({ kind: "katex", element: unit.element });
      continue;
    }
    const from = Math.max(startOffset - unit.start, 0);
    const to = Math.min(endOffset - unit.start, unit.end - unit.start);
    if (to > from) {
      pieces.push({
        kind: "text",
        node: unit.node,
        startOffset: from,
        endOffset: to,
      });
    }
  }
  return pieces;
}

/**
 * Whether `range` starts in, ends in, or spans any existing highlight.
 *
 * Overlapping highlights are rejected rather than rendered. Painting one
 * would nest `<mark>` elements, and a nested mark is unreachable by both
 * mouse and keyboard: the click handler searches from a mark's parent for an
 * enclosing interactive control and finds the outer `mark[role="button"]`,
 * so it opens neither editor, while paint() skips the tab stop for the same
 * reason. Supporting overlap properly would mean splitting ranges and
 * deciding which highlight a click refers to -- a feature, not a guard.
 *
 * Endpoint checks alone are not enough: a selection can begin and end in
 * clean text while fully enclosing a mark. `intersectsNode` covers that case.
 * Ranges merely adjacent to a mark (ending exactly where it starts, or
 * starting exactly where it ends) do not overlap and stay allowed.
 */
export function rangeTouchesHighlight(root: HTMLElement, range: Range): boolean {
  const endpointInside = (node: Node | null) => {
    const element =
      node?.nodeType === Node.ELEMENT_NODE
        ? (node as Element)
        : node?.parentElement;
    return Boolean(element?.closest?.("mark[data-highlight-id]"));
  };
  if (
    endpointInside(range.startContainer) ||
    endpointInside(range.endContainer)
  ) {
    return true;
  }

  for (const mark of root.querySelectorAll("mark[data-highlight-id]")) {
    if (isInHiddenSubtree(mark, root)) continue;
    if (range.intersectsNode?.(mark)) return true;
  }
  return false;
}

/**
 * Whether stored offsets still point at the text they were created from.
 * Guards against silently painting the wrong words after a note is edited.
 */
export function isAnchorValid(
  root: HTMLElement,
  startOffset: number,
  endOffset: number,
  textSnippet: string
): boolean {
  const text = highlightableText(root);
  if (endOffset > text.length) return false;
  return text.slice(startOffset, endOffset) === textSnippet;
}

interface LegacySpan {
  node: Text;
  start: number;
  end: number;
}

function legacyTextSpans(root: HTMLElement): LegacySpan[] {
  const spans: LegacySpan[] = [];
  let cursor = 0;

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.nodeValue ?? "";
      if (value.length > 0) {
        spans.push({
          node: node as Text,
          start: cursor,
          end: cursor + value.length,
        });
        cursor += value.length;
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    if (element !== root && isExcludedElement(element, LEGACY_EXCLUDED_SELECTOR)) {
      return;
    }

    for (let child = element.firstChild; child; child = child.nextSibling) {
      walk(child);
    }
  };

  walk(root);
  return spans;
}

/**
 * Re-anchor a highlight created under the legacy exclusion rules (when `code`,
 * `pre`, and `.katex` were skipped) into the current text-space. Resolves the
 * legacy offsets to exact DOM endpoints and re-serializes them, preserving both
 * repeated snippets and highlights that originally bridged over inline code or
 * math. Returns null if the legacy anchor itself no longer matches the note.
 */
export function migrateLegacyAnchor(
  root: HTMLElement,
  startOffset: number,
  endOffset: number,
  textSnippet: string
): SerializedRange | null {
  const spans = legacyTextSpans(root);
  const legacyText = spans.map((span) => span.node.nodeValue ?? "").join("");
  if (endOffset > legacyText.length) return null;
  if (legacyText.slice(startOffset, endOffset) !== textSnippet) return null;

  let firstNode: Text | null = null;
  let firstOffset = 0;
  let lastNode: Text | null = null;
  let lastOffset = 0;

  for (const span of spans) {
    if (span.end <= startOffset || span.start >= endOffset) continue;
    const from = Math.max(startOffset - span.start, 0);
    const to = Math.min(endOffset - span.start, span.end - span.start);
    if (to <= from) continue;

    if (!firstNode) {
      firstNode = span.node;
      firstOffset = from;
    }
    lastNode = span.node;
    lastOffset = to;
  }

  if (!firstNode || !lastNode) return null;

  const range = root.ownerDocument.createRange();
  range.setStart(firstNode, firstOffset);
  range.setEnd(lastNode, lastOffset);
  return serializeRangeInternal(root, range, true);
}

/**
 * Best-effort recovery for a highlight whose offsets have drifted: if the exact
 * snippet still occurs exactly once in the note, re-anchor to that occurrence.
 * Ambiguous or missing snippets return null so the caller can mark it orphaned.
 */
export function recoverAnchor(
  root: HTMLElement,
  textSnippet: string
): { startOffset: number; endOffset: number } | null {
  if (textSnippet.length === 0) return null;
  const text = highlightableText(root);
  const first = text.indexOf(textSnippet);
  if (first === -1) return null;
  if (text.indexOf(textSnippet, first + 1) !== -1) return null; // ambiguous
  return { startOffset: first, endOffset: first + textSnippet.length };
}

export const INTERACTIVE_CONTROL_SELECTOR = "a[href], button, [role='button']";

export function findHighlightMarks(
  root: HTMLElement,
  highlightId: string
): HTMLElement[] {
  const marks: HTMLElement[] = [];
  for (const mark of root.querySelectorAll<HTMLElement>("mark[data-highlight-id]")) {
    if (mark.dataset.highlightId === highlightId) marks.push(mark);
  }
  return marks;
}

export function findHighlightFocusTarget(
  root: HTMLElement,
  highlightId: string
): HTMLElement | null {
  for (const mark of root.querySelectorAll<HTMLElement>(
    "mark[data-highlight-id][tabindex]"
  )) {
    if (mark.dataset.highlightId === highlightId) return mark;
  }
  for (const trigger of root.querySelectorAll<HTMLElement>(
    "[data-highlight-trigger]"
  )) {
    if (trigger.dataset.highlightTrigger === highlightId) return trigger;
  }
  return null;
}

function closestInRoot<T extends Element>(
  root: HTMLElement,
  start: Element | null,
  selector: string
): T | null {
  const match = start?.closest<T>(selector) ?? null;
  return match && root.contains(match) ? match : null;
}

function targetElement(target: EventTarget | null): Element | null {
  if (!target || typeof (target as Node).nodeType !== "number") return null;
  const node = target as Node;
  return node.nodeType === Node.ELEMENT_NODE
    ? (node as Element)
    : node.parentElement;
}

export function findEnclosingLinkForHighlight(
  root: HTMLElement,
  clickedMark: HTMLElement,
  highlightId: string
): HTMLAnchorElement | null {
  const direct = closestInRoot<HTMLAnchorElement>(
    root,
    clickedMark.parentElement,
    "a[href]"
  );
  if (direct) return direct;

  for (const mark of findHighlightMarks(root, highlightId)) {
    const link = closestInRoot<HTMLAnchorElement>(
      root,
      mark.parentElement,
      "a[href]"
    );
    if (link) return link;
  }
  return null;
}

export type RootClickAction =
  | { kind: "open-mark"; mark: HTMLElement; moveFocusIn: boolean }
  | { kind: "suppress-link" }
  | { kind: "ignore" };

function selectionIntersectsLink(
  link: HTMLAnchorElement,
  selection: Selection | null
): boolean {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return false;
  }
  const range = selection.getRangeAt(0);
  return Boolean(range.intersectsNode?.(link));
}

function canOpenMark(
  root: HTMLElement,
  mark: HTMLElement,
  primaryPlainClick: boolean
): boolean {
  const control = closestInRoot<HTMLElement>(
    root,
    mark.parentElement,
    INTERACTIVE_CONTROL_SELECTOR
  );
  if (!control) return true;
  return control.matches("a[href]") && primaryPlainClick;
}

/**
 * Resolve clicks inside `root` when highlights, triggers, and links overlap.
 * Plain primary clicks on a highlighted link open the highlight editor instead
 * of navigating away, while modifier clicks still follow the link and a click
 * fired at the end of a pointer drag selection intersecting a link is
 * suppressed so the selection popover stays open. Keyboard activations
 * (`detail === 0`) on unhighlighted links are never suppressed and on marks
 * move focus into the opened popover.
 */
export function resolveRootClick(
  root: HTMLElement,
  target: EventTarget | null,
  options: {
    selection: Selection | null;
    primaryPlainClick: boolean;
    detail: number;
  }
): RootClickAction {
  const element = targetElement(target);
  if (!element || !root.contains(element)) return { kind: "ignore" };

  const trigger = closestInRoot<HTMLElement>(
    root,
    element,
    "[data-highlight-trigger]"
  );
  if (trigger) {
    const id = trigger.dataset.highlightTrigger;
    const mark = id ? findHighlightMarks(root, id)[0] : undefined;
    return mark
      ? { kind: "open-mark", mark, moveFocusIn: options.detail === 0 }
      : { kind: "ignore" };
  }

  const mark = closestInRoot<HTMLElement>(
    root,
    element,
    "mark[data-highlight-id]"
  );
  if (mark) {
    return canOpenMark(root, mark, options.primaryPlainClick)
      ? { kind: "open-mark", mark, moveFocusIn: options.detail === 0 }
      : { kind: "ignore" };
  }

  const link = closestInRoot<HTMLAnchorElement>(root, element, "a[href]");
  if (
    link &&
    options.detail > 0 &&
    options.primaryPlainClick &&
    selectionIntersectsLink(link, options.selection)
  ) {
    return { kind: "suppress-link" };
  }

  return { kind: "ignore" };
}

export interface PopoverAnchorRect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

export interface PopoverLayoutInput {
  anchor: PopoverAnchorRect;
  popoverWidth: number;
  popoverHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  scrollX: number;
  scrollY: number;
  margin?: number;
  gap?: number;
}

export interface PopoverCoordinates {
  left: number;
  top: number;
}

/**
 * Place the popover centered on `anchor` in document coordinates, clamped to
 * the viewport horizontally and flipped above the anchor if placing it below
 * would clip past the bottom edge while space exists above.
 */
export function computePopoverPosition(
  input: PopoverLayoutInput
): PopoverCoordinates {
  const margin = input.margin ?? 8;
  const gap = input.gap ?? 8;
  const {
    anchor,
    popoverWidth,
    popoverHeight,
    viewportWidth,
    viewportHeight,
    scrollX,
    scrollY,
  } = input;

  const desiredViewportLeft = anchor.left + anchor.width / 2 - popoverWidth / 2;
  const maxViewportLeft = Math.max(margin, viewportWidth - margin - popoverWidth);
  const clampedViewportLeft = Math.min(
    Math.max(desiredViewportLeft, margin),
    maxViewportLeft
  );

  const belowViewportTop = anchor.bottom + gap;
  const aboveViewportTop = anchor.top - gap - popoverHeight;
  const fitsBelow = belowViewportTop + popoverHeight <= viewportHeight - margin;
  const fitsAbove = aboveViewportTop >= margin;
  const moreRoomAbove = anchor.top > viewportHeight - anchor.bottom;

  let chosenViewportTop = belowViewportTop;
  if (!fitsBelow && (fitsAbove || moreRoomAbove)) {
    chosenViewportTop = Math.max(margin, aboveViewportTop);
  }

  return {
    left: scrollX + clampedViewportLeft,
    top: scrollY + chosenViewportTop,
  };
}
