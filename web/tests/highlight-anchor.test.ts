import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

import {
  computePopoverPosition,
  findEnclosingLinkForHighlight,
  findHighlightFocusTarget,
  highlightableText,
  isAnchorValid,
  migrateLegacyAnchor,
  rangePieces,
  rangeTouchesHighlight,
  recoverAnchor,
  resolveRootClick,
  serializeRange,
} from "../src/scripts/highlight-anchor.ts";

/**
 * The anchoring module talks to the DOM, so each test builds a small note-like
 * document and installs its globals before exercising the pure functions.
 */
function mount(html: string): HTMLElement {
  const dom = new JSDOM(`<article class="prose">${html}</article>`);
  const g = globalThis as Record<string, unknown>;
  g.document = dom.window.document;
  g.Node = dom.window.Node;
  g.NodeFilter = dom.window.NodeFilter;
  return dom.window.document.querySelector(".prose") as HTMLElement;
}

function katexHtml(tex: string, visualHtml: string): string {
  return (
    `<span class="katex">` +
    `<span class="katex-mathml"><math><semantics><mrow><mi>${tex}</mi></mrow>` +
    `<annotation encoding="application/x-tex">${tex}</annotation></semantics></math></span>` +
    `<span class="katex-html" aria-hidden="true">${visualHtml}</span>` +
    `</span>`
  );
}

test("concatenates paragraphs in order", () => {
  const root = mount("<p>Hello </p><p>world</p>");
  assert.equal(highlightableText(root), "Hello world");
});

test("excludes interactive and opt-out subtrees", () => {
  const root = mount(
    '<p>before </p><div data-no-highlight>ignored</div>' +
      '<div class="code-tabs__list"><button>Python</button></div>' +
      "<algo-player>steps</algo-player><p> after</p>"
  );
  assert.equal(highlightableText(root), "before  after");
});

test("excludes any unlisted custom element", () => {
  // ~25 interactive viz components are embedded across the notes and new
  // ones are added regularly; excluding them by convention (hyphenated tag
  // name, the platform's own rule for custom elements) rather than an
  // enumerated list means a brand-new, never-listed tag is still excluded.
  const root = mount(
    "<p>before</p><totally-unlisted-widget>hidden</totally-unlisted-widget><p>after</p>"
  );
  assert.equal(highlightableText(root), "beforeafter");
});

test("excludes controls inside custom elements", () => {
  // Mirrors <pattern-viz-modal><button>...</button><dialog>...</dialog></pattern-viz-modal>:
  // a trigger label and a close button, both plain HTML, inside a component
  // that manages its own subtree. Their text must not leak into highlights.
  const root = mount(
    "<p>before</p>" +
      "<pattern-viz-modal><button>▶ Two Pointers</button>" +
      '<dialog><div class="inner"><button>✕</button><algo-player>steps</algo-player></div></dialog>' +
      "</pattern-viz-modal><p>after</p>"
  );
  assert.equal(highlightableText(root), "beforeafter");
});

test("serializes selection inside one paragraph", () => {
  const root = mount("<p>Big-O hides constants</p>");
  const textNode = root.querySelector("p")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(textNode, 6);
  range.setEnd(textNode, 11);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 6,
    endOffset: 11,
    textSnippet: "hides",
  });
});

test("element end boundary stays bounded", () => {
  // Browsers routinely report a multi-paragraph selection as ending at
  // (parentElement, childIndex). Resolving that to the *start* of the child's
  // subtree used to extend the highlight across every later block.
  const root = mount("<p>first</p><p>second</p><h2>heading</h2><p>third</p>");
  const firstText = root.querySelectorAll("p")[0].firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(firstText, 0);
  // End just after the second <p>: index 2 among root's children.
  range.setEnd(root, 2);

  const serialized = serializeRange(root, range);
  assert.equal(serialized?.textSnippet, "firstsecond");
});

test("element start boundary resolves forward", () => {
  const root = mount("<p>alpha</p><p>beta</p><p>gamma</p>");
  const range = root.ownerDocument.createRange();
  // Start before the second <p>, end at the close of the third.
  range.setStart(root, 1);
  range.setEnd(root, 3);

  const serialized = serializeRange(root, range);
  assert.equal(serialized?.textSnippet, "betagamma");
});

test("selects standalone inline code", () => {
  const root = mount("<p>before <code>two_sum</code> after</p>");
  const codeText = root.querySelector("code")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(codeText, 0);
  range.setEnd(codeText, 7);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 7,
    endOffset: 14,
    textSnippet: "two_sum",
  });
});

test("selects inline code inside bold", () => {
  const root = mount("<p>Use <strong><code>O(n)</code></strong> time</p>");
  const startText = root.querySelector("p")!.firstChild!;
  const endText = root.querySelector("p")!.lastChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(startText, 0);
  range.setEnd(endText, 5);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 13,
    textSnippet: "Use O(n) time",
  });
});

test("selects inline code inside table", () => {
  const root = mount(
    "<table><tbody><tr><td><code>dp[i]</code></td><td>value</td></tr></tbody></table>"
  );
  const codeText = root.querySelector("code")!.firstChild!;
  const tdText = root.querySelectorAll("td")[1].firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(codeText, 0);
  range.setEnd(tdText, 5);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 10,
    textSnippet: "dp[i]value",
  });
});

test("selects Shiki fenced code lines", () => {
  const root = mount(
    "<p>Code:</p>" +
      '<pre class="astro-code"><code><span class="line"><span>for</span><span> i in range(n):</span></span></code></pre>' +
      "<p>Done</p>"
  );
  const pre = root.querySelector("pre")!;
  const firstToken = pre.querySelectorAll("span > span")[0].firstChild!;
  const secondToken = pre.querySelectorAll("span > span")[1].firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(firstToken, 0);
  range.setEnd(secondToken, 15);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 5,
    endOffset: 23,
    textSnippet: "for i in range(n):",
  });
});

test("code tabs keep offsets invariant", () => {
  const html =
    '<div class="code-tabs" data-code-tabs>' +
    '<div role="tablist" class="code-tabs__list">' +
    '<button type="button" role="tab">Python</button>' +
    '<button type="button" role="tab">Rust</button>' +
    "</div>" +
    '<div role="tabpanel" class="code-tabs__panel"><pre><code>x = 1</code></pre></div>' +
    '<div role="tabpanel" class="code-tabs__panel" hidden><pre><code>let x = 1;</code></pre></div>' +
    "</div><p>after</p>";
  const root = mount(html);
  const afterText = root.querySelector("p")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(afterText, 0);
  range.setEnd(afterText, 5);

  const beforeSwitch = serializeRange(root, range);
  // Simulate switching tabs by toggling [hidden] on panels.
  const panels = root.querySelectorAll<HTMLElement>(".code-tabs__panel");
  panels[0].hidden = true;
  panels[1].hidden = false;
  const afterSwitch = serializeRange(root, range);

  assert.deepEqual(beforeSwitch, {
    startOffset: 15,
    endOffset: 20,
    textSnippet: "after",
  });
  assert.deepEqual(afterSwitch, beforeSwitch);
});

test("skips hidden trailing code panels", () => {
  const html =
    "<p>before</p>" +
    '<div class="code-tabs" data-code-tabs>' +
    '<div role="tabpanel" class="code-tabs__panel"><pre><code>x = 1</code></pre></div>' +
    '<div role="tabpanel" class="code-tabs__panel" hidden><pre><code>let x = 1;</code></pre></div>' +
    "</div><p>after</p>";
  const root = mount(html);
  const pyCode = root.querySelector(".code-tabs__panel:not([hidden]) code")!.firstChild!;
  const afterP = root.querySelectorAll("p")[1];
  const range = root.ownerDocument.createRange();
  range.setStart(pyCode, 0);
  range.setEnd(afterP, 0);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 6,
    endOffset: 11,
    textSnippet: "x = 1",
  });
});

test("skips hidden leading code panels", () => {
  const html =
    "<p>before</p>" +
    '<div class="code-tabs" data-code-tabs>' +
    '<div role="tabpanel" class="code-tabs__panel" hidden><pre><code>x = 1</code></pre></div>' +
    '<div role="tabpanel" class="code-tabs__panel"><pre><code>let x = 1;</code></pre></div>' +
    "</div><p>after</p>";
  const root = mount(html);
  const beforeText = root.querySelectorAll("p")[0].firstChild!;
  const rustCode = root.querySelector(".code-tabs__panel:not([hidden]) code")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(beforeText, 6);
  range.setEnd(rustCode, 10);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 11,
    endOffset: 21,
    textSnippet: "let x = 1;",
  });
});

test("cross-tabs drag stops at hidden panel", () => {
  const html =
    "<p>before</p>" +
    '<div class="code-tabs" data-code-tabs>' +
    '<div role="tabpanel" class="code-tabs__panel"><pre><code>x = 1</code></pre></div>' +
    '<div role="tabpanel" class="code-tabs__panel" hidden><pre><code>let x = 1;</code></pre></div>' +
    "</div><p>after</p>";
  const root = mount(html);
  const beforeText = root.querySelectorAll("p")[0].firstChild!;
  const afterText = root.querySelectorAll("p")[1].firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(beforeText, 0);
  range.setEnd(afterText, 5);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 11,
    textSnippet: "beforex = 1",
  });
});

test("selects standalone inline KaTeX math", () => {
  const root = mount(
    `<p>Cost is ${katexHtml("O(n \\log n)", '<span class="base">O(n log n)</span>')} total</p>`
  );
  const mathVisual = root.querySelector(".katex-html .base")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(mathVisual, 0);
  range.setEnd(mathVisual, 10);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 8,
    endOffset: 19,
    textSnippet: "O(n \\log n)",
  });
});

test("selects prose across display KaTeX", () => {
  const root = mount(
    `<p>Given </p><span class="katex-display">${katexHtml(
      "\\frac{n^2}{2}",
      '<span class="base">2n2</span>'
    )}</span><p> steps</p>`
  );
  const startText = root.querySelectorAll("p")[0].firstChild!;
  const endText = root.querySelectorAll("p")[1].firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(startText, 0);
  range.setEnd(endText, 6);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 25,
    textSnippet: "Given \\frac{n^2}{2} steps",
  });
  const pieces = rangePieces(root, 0, 25);
  assert.equal(pieces.length, 3);
  assert.equal(pieces[1].kind, "katex");
});

test("skips KaTeX on leading edge", () => {
  const root = mount(
    `<p>Cost ${katexHtml("n^2", '<span class="strut"></span><span class="base">n2</span>')} here</p>`
  );
  const before = root.querySelector("p")!.firstChild!;
  const mathStart = root.querySelector(".katex-html .base")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(before, 0);
  range.setEnd(mathStart, 0);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 5,
    textSnippet: "Cost ",
  });
});

test("skips KaTeX at MathML boundary", () => {
  const root = mount(
    `<p>Cost ${katexHtml("n^2", '<span class="base">n2</span>')} here</p>`
  );
  const before = root.querySelector("p")!.firstChild!;
  const katexEl = root.querySelector(".katex")!;
  const mathmlText = root.querySelector(".katex-mathml mi")!.firstChild!;

  const atSlotOne = root.ownerDocument.createRange();
  atSlotOne.setStart(before, 0);
  atSlotOne.setEnd(katexEl, 1);
  assert.deepEqual(serializeRange(root, atSlotOne), {
    startOffset: 0,
    endOffset: 5,
    textSnippet: "Cost ",
  });

  const inMathml = root.ownerDocument.createRange();
  inMathml.setStart(before, 0);
  inMathml.setEnd(mathmlText, 1);
  assert.deepEqual(serializeRange(root, inMathml), {
    startOffset: 0,
    endOffset: 5,
    textSnippet: "Cost ",
  });
});

test("skips KaTeX on trailing edge", () => {
  const root = mount(
    `<p>Cost ${katexHtml("n^2", '<span class="base">n2</span>')} here</p>`
  );
  const mathEnd = root.querySelector(".katex-html .base")!.firstChild!;
  const after = root.querySelector("p")!.lastChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(mathEnd, 2);
  range.setEnd(after, 5);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 8,
    endOffset: 13,
    textSnippet: " here",
  });
});

test("clamps overshoots into excluded elements", () => {
  const root = mount(
    "<p>before</p>" +
      '<div class="wrapper"><pattern-viz-modal><div class="inner"><button>Two Pointers</button></div></pattern-viz-modal></div>' +
      "<p>after</p>"
  );
  const beforeText = root.querySelectorAll("p")[0].firstChild!;
  const innerDiv = root.querySelector(".inner")!;

  const range = root.ownerDocument.createRange();
  range.setStart(beforeText, 0);
  // Element-node endpoint inside a single-child wrapper around an excluded widget.
  range.setEnd(innerDiv, 1);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 0,
    endOffset: 6,
    textSnippet: "before",
  });
});

test("clamps start inside excluded element", () => {
  const root = mount(
    "<p>before</p><div data-no-highlight><span>ignored</span></div><p>after</p>"
  );
  const ignoredText = root.querySelector("[data-no-highlight] span")!.firstChild!;
  const afterText = root.querySelectorAll("p")[1].firstChild!;

  const range = root.ownerDocument.createRange();
  range.setStart(ignoredText, 2);
  range.setEnd(afterText, 5);

  assert.deepEqual(serializeRange(root, range), {
    startOffset: 6,
    endOffset: 11,
    textSnippet: "after",
  });
});

test("rejects fully excluded selection", () => {
  const root = mount(
    "<p>before </p><pattern-viz-modal><button>Two Pointers</button></pattern-viz-modal><p> after</p>"
  );
  const buttonText = root.querySelector("button")!.firstChild!;

  const range = root.ownerDocument.createRange();
  range.setStart(buttonText, 0);
  range.setEnd(buttonText, 12);

  assert.equal(serializeRange(root, range), null);
});

test("rejects whitespace-only selection", () => {
  const root = mount("<p>a   b</p>");
  const textNode = root.querySelector("p")!.firstChild!;
  const range = root.ownerDocument.createRange();
  range.setStart(textNode, 1);
  range.setEnd(textNode, 4);

  assert.equal(serializeRange(root, range), null);
});

test("splits highlight across paragraphs", () => {
  const root = mount("<p>alpha</p><p>beta</p>");
  // "pha" + "be" — crosses the paragraph boundary.
  const pieces = rangePieces(root, 2, 7);

  assert.equal(pieces.length, 2);
  assert.equal(pieces[0].kind, "text");
  assert.equal(pieces[1].kind, "text");
  if (pieces[0].kind === "text" && pieces[1].kind === "text") {
    assert.equal(pieces[0].node.nodeValue, "alpha");
    assert.deepEqual(
      [pieces[0].startOffset, pieces[0].endOffset],
      [2, 5]
    );
    assert.equal(pieces[1].node.nodeValue, "beta");
    assert.deepEqual(
      [pieces[1].startOffset, pieces[1].endOffset],
      [0, 2]
    );
  }
});

test("skips excluded zones in pieces", () => {
  const root = mount("<p>keep</p><algo-player>DROP</algo-player><p>keep2</p>");
  // Text-space is "keepkeep2"; offsets 2..6 cover "ep" + "ke".
  const pieces = rangePieces(root, 2, 6);

  assert.equal(pieces.length, 2);
  assert.equal(pieces[0].kind, "text");
  assert.equal(pieces[1].kind, "text");
  if (pieces[0].kind === "text" && pieces[1].kind === "text") {
    assert.equal(pieces[0].node.nodeValue, "keep");
    assert.equal(pieces[1].node.nodeValue, "keep2");
  }
});

test("keeps link text highlightable", () => {
  // Notes cross-link to problem pages, so anchor text must remain selectable.
  // The click handler is what protects navigation, not an exclusion here.
  const root = mount('<p>see <a href="/x">Maximum Subarray</a> next</p>');
  assert.equal(highlightableText(root), "see Maximum Subarray next");

  const pieces = rangePieces(root, 4, 20);
  const joined = pieces
    .map((piece) => (piece.kind === "text" ? piece.node.nodeValue : ""))
    .join("");
  assert.equal(joined, "Maximum Subarray");
});

test("validates unchanged anchor", () => {
  const root = mount("<p>constant factors drop out</p>");
  assert.equal(isAnchorValid(root, 0, 8, "constant"), true);
});

test("invalidates shifted anchor", () => {
  const root = mount("<p>the constant factors drop out</p>");
  assert.equal(isAnchorValid(root, 0, 8, "constant"), false);
});

test("invalidates out-of-bounds anchor", () => {
  const root = mount("<p>short</p>");
  assert.equal(isAnchorValid(root, 0, 500, "short"), false);
});

test("migrates repeated legacy prose anchor", () => {
  // "step" appears twice; recoverAnchor() would bail as ambiguous, while
  // legacy migration anchors to the exact legacy occurrence after <code>.
  const root = mount("<p>step <code>foo</code> then step</p>");
  assert.equal(recoverAnchor(root, "step"), null);
  assert.deepEqual(migrateLegacyAnchor(root, 11, 15, "step"), {
    startOffset: 14,
    endOffset: 18,
    textSnippet: "step",
  });
});

test("migrates legacy bridged code and math", () => {
  const root = mount(
    `<p>Cost <code>fn</code> is ${katexHtml("O(n)", '<span class="base">O(n)</span>')} always</p>`
  );
  // Legacy text-space skipped <code> and .katex: "Cost  is  always".
  // Highlighting "Cost  is  always" spanned offsets 0..16.
  assert.deepEqual(migrateLegacyAnchor(root, 0, 16, "Cost  is  always"), {
    startOffset: 0,
    endOffset: 22,
    textSnippet: "Cost fn is O(n) always",
  });
});

test("migrates legacy prose colliding with code", () => {
  // In expanded text-space, [0, 1] matches <code>n</code>, so an unversioned
  // isAnchorValid() check would silently move the prose highlight into code.
  const root = mount("<p><code>n</code>n</p>");
  assert.equal(isAnchorValid(root, 0, 1, "n"), true);
  assert.deepEqual(migrateLegacyAnchor(root, 0, 1, "n"), {
    startOffset: 1,
    endOffset: 2,
    textSnippet: "n",
  });
});

test("migrates full legacy range across code tabs", () => {
  const root = mount(
    "<p>before</p>" +
      '<div class="code-tabs">' +
      '<div role="tablist" class="code-tabs__list"><button>Python</button><button>Rust</button></div>' +
      '<div role="tabpanel" class="code-tabs__panel"><pre><code>x = 1</code></pre></div>' +
      '<div role="tabpanel" class="code-tabs__panel" hidden><pre><code>let x = 1;</code></pre></div>' +
      "</div><p>after</p>"
  );
  const legacySpan = "beforePythonRustafter";
  const expected = {
    startOffset: 0,
    endOffset: 26,
    textSnippet: "beforex = 1let x = 1;after",
  };
  assert.deepEqual(
    migrateLegacyAnchor(root, 0, legacySpan.length, legacySpan),
    expected
  );

  const panels = root.querySelectorAll<HTMLElement>(".code-tabs__panel");
  panels[0].hidden = true;
  panels[1].hidden = false;
  assert.deepEqual(
    migrateLegacyAnchor(root, 0, legacySpan.length, legacySpan),
    expected
  );
});

test("rejects stale legacy anchor", () => {
  const root = mount("<p>completely rewritten</p>");
  assert.equal(migrateLegacyAnchor(root, 0, 5, "other"), null);
});

test("recovers drifted unique snippet", () => {
  const root = mount("<p>the constant factors drop out</p>");
  assert.deepEqual(recoverAnchor(root, "constant"), {
    startOffset: 4,
    endOffset: 12,
  });
});

test("refuses ambiguous recovery snippet", () => {
  const root = mount("<p>drop it and drop it again</p>");
  assert.equal(recoverAnchor(root, "drop"), null);
});

test("refuses missing recovery snippet", () => {
  const root = mount("<p>rewritten entirely</p>");
  assert.equal(recoverAnchor(root, "constant"), null);
});

/**
 * Overlap rejection needs real Range objects, so these tests mount their own
 * document rather than reusing mount(), which only returns the root element.
 */
function mountWithDoc(html: string) {
  const dom = new JSDOM(`<article class="prose">${html}</article>`);
  const g = globalThis as Record<string, unknown>;
  g.document = dom.window.document;
  g.Node = dom.window.Node;
  g.NodeFilter = dom.window.NodeFilter;
  const doc = dom.window.document;
  const root = doc.querySelector(".prose") as HTMLElement;
  const range = (
    startNode: Node,
    startOffset: number,
    endNode: Node,
    endOffset: number
  ) => {
    const r = doc.createRange();
    r.setStart(startNode, startOffset);
    r.setEnd(endNode, endOffset);
    return r;
  };
  return { doc, root, range };
}

/** "alpha " + <mark>beta</mark> + " gamma delta" */
function mountHighlighted() {
  const ctx = mountWithDoc(
    '<p>alpha <mark data-highlight-id="h1" role="button" tabindex="0">beta</mark> gamma delta</p>'
  );
  const p = ctx.doc.querySelector("p") as HTMLElement;
  return {
    ...ctx,
    before: p.firstChild as Text,
    inMark: (ctx.doc.querySelector("mark") as HTMLElement).firstChild as Text,
    after: p.lastChild as Text,
  };
}

test("rejects selection enclosing highlight", () => {
  // The regression: both endpoints sit in clean text, so an endpoint-only
  // check passes and paint() nests one mark[role=button] inside another,
  // leaving the enclosed highlight unreachable by mouse and keyboard.
  const { root, range, before, after } = mountHighlighted();
  assert.equal(rangeTouchesHighlight(root, range(before, 0, after, 6)), true);
});

test("rejects selections crossing highlight edges", () => {
  const { root, range, before, inMark, after } = mountHighlighted();
  assert.equal(rangeTouchesHighlight(root, range(inMark, 1, after, 4)), true);
  assert.equal(rangeTouchesHighlight(root, range(before, 1, inMark, 2)), true);
});

test("rejects selection inside highlight", () => {
  const { root, range, inMark } = mountHighlighted();
  assert.equal(rangeTouchesHighlight(root, range(inMark, 0, inMark, 4)), true);
});

test("rejects wrapped math element selection", () => {
  const ctx = mountWithDoc(
    `<p>a <mark data-highlight-id="h1">${katexHtml("n", '<span class="base">n</span>')}</mark> b</p>`
  );
  const base = ctx.doc.querySelector(".katex-html .base")!;
  assert.equal(rangeTouchesHighlight(ctx.root, ctx.range(base, 0, base, 1)), true);
});

test("allows selections in clean text", () => {
  const { root, range, before, after } = mountHighlighted();
  assert.equal(rangeTouchesHighlight(root, range(before, 0, before, 5)), false);
  assert.equal(rangeTouchesHighlight(root, range(after, 1, after, 6)), false);
});

test("allows selections adjacent to highlight", () => {
  // Ending exactly where a mark begins (or starting exactly where it ends) is
  // not an overlap; rejecting these would make text beside a highlight
  // un-highlightable.
  const { root, range, before, after } = mountHighlighted();
  assert.equal(rangeTouchesHighlight(root, range(before, 0, before, 6)), false);
  assert.equal(rangeTouchesHighlight(root, range(after, 0, after, 6)), false);
});

test("allows selection with no highlights", () => {
  const ctx = mountWithDoc("<p>alpha beta gamma</p>");
  const text = (ctx.doc.querySelector("p") as HTMLElement).firstChild as Text;
  assert.equal(
    rangeTouchesHighlight(ctx.root, ctx.range(text, 0, text, 10)),
    false
  );
});

test("ignores marks inside hidden panels", () => {
  const ctx = mountWithDoc(
    '<div class="code-tabs">' +
      '<div class="code-tabs__panel"><pre><code>x = 1</code></pre></div>' +
      '<div class="code-tabs__panel" hidden><pre><code><mark data-highlight-id="h1">let x = 1;</mark></code></pre></div>' +
      "</div><p>after</p>"
  );
  const pyCode = ctx.doc.querySelector(".code-tabs__panel:not([hidden]) code")!.firstChild!;
  const afterP = ctx.doc.querySelector("p")!;
  assert.equal(
    rangeTouchesHighlight(ctx.root, ctx.range(pyCode, 0, afterP, 0)),
    false
  );
});

/**
 * The overlap guard runs inside NoteHighlighter's selectionchange handler,
 * which is not importable from a .astro component. This models the handler's
 * state machine around rangeTouchesHighlight so the drag sequence that
 * strands a stale pendingRange stays covered.
 */
function selectionMachine(root: HTMLElement) {
  const state = { pendingRange: null as string | null, popoverHidden: true };
  return {
    state,
    /** Mirrors onSelectionChange: reject-and-close, or store-and-open. */
    onSelectionChange(range: Range) {
      if (rangeTouchesHighlight(root, range)) {
        // close() clears pendingRange and hides the popover.
        if (!state.popoverHidden) {
          state.pendingRange = null;
          state.popoverHidden = true;
        }
        return;
      }
      state.pendingRange = range.toString();
      state.popoverHidden = false;
    },
    /** Mirrors applyColor's pendingRange branch. */
    applyColor() {
      if (state.popoverHidden || !state.pendingRange) return null;
      return state.pendingRange;
    },
  };
}

test("discards prefix on overlap drag", () => {
  // selectionchange fires per frame. An early frame stores a valid prefix and
  // opens the popover; when the drag then crosses a highlight the guard must
  // close it, or picking a colour silently highlights the prefix instead of
  // the rejected selection the user actually made.
  const { root, range, before, after } = mountHighlighted();
  const machine = selectionMachine(root);

  machine.onSelectionChange(range(before, 0, before, 4)); // "alph" — accepted
  assert.equal(machine.state.pendingRange, "alph");
  assert.equal(machine.state.popoverHidden, false);

  machine.onSelectionChange(range(before, 0, after, 6)); // crosses the mark
  assert.equal(machine.state.pendingRange, null);
  assert.equal(machine.state.popoverHidden, true);
  assert.equal(machine.applyColor(), null);
});

test("keeps state untouched when rejected", () => {
  const { root, range, inMark } = mountHighlighted();
  const machine = selectionMachine(root);

  machine.onSelectionChange(range(inMark, 0, inMark, 4)); // starts in the mark
  assert.equal(machine.state.pendingRange, null);
  assert.equal(machine.state.popoverHidden, true);
});

test("keeps pending range in clean text", () => {
  const { root, range, before } = mountHighlighted();
  const machine = selectionMachine(root);

  machine.onSelectionChange(range(before, 0, before, 3));
  machine.onSelectionChange(range(before, 0, before, 5));
  assert.equal(machine.state.pendingRange, "alpha");
  assert.equal(machine.applyColor(), "alpha");
});

test("skips hidden study sections and marks inside them", () => {
  const root = mount(
    '<h1 id="top">Intro</h1>' +
      '<section data-study-tab="core" hidden><p>hidden <mark data-highlight-id="h1">core</mark> text</p></section>' +
      '<section data-study-tab="extensions"><p>visible extension</p></section>',
  );
  const intro = root.querySelector("h1")!.firstChild as Text;
  const ext = root.querySelector('[data-study-tab="extensions"] p')!
    .firstChild as Text;

  const r = document.createRange();
  r.setStart(intro, 0);
  r.setEnd(ext, 7);

  // Hidden section stops serialization before bridging hidden text, and hidden
  // marks inside it do not cause false overlap rejection.
  assert.equal(rangeTouchesHighlight(root, r), false);
  const serialized = serializeRange(root, r);
  assert.equal(serialized?.textSnippet, "Intro");
});

test("plain click on highlighted link opens the highlight instead of navigating", () => {
  const { doc, root } = mountWithDoc(
    '<p>Read <a href="../python-essentials/"><mark data-highlight-id="h1">Python Essentials</mark></a> next</p>'
  );
  const mark = doc.querySelector("mark") as HTMLElement;
  const textNode = mark.firstChild as Text;

  assert.deepEqual(
    resolveRootClick(root, textNode, {
      selection: null,
      primaryPlainClick: true,
      detail: 1,
    }),
    { kind: "open-mark", mark, moveFocusIn: false }
  );

  // Modifier/middle-clicks still follow the enclosing link natively.
  assert.deepEqual(
    resolveRootClick(root, mark, {
      selection: null,
      primaryPlainClick: false,
      detail: 1,
    }),
    { kind: "ignore" }
  );
});

test("unhighlighted link text stays clickable while drag selections suppress navigation", () => {
  const ctx = mountWithDoc(
    '<p>Read <a href="../python-essentials/">Python <mark data-highlight-id="h1">Essentials</mark></a> next</p>' +
      "<p>Separate paragraph</p>"
  );
  const link = ctx.doc.querySelector("a")!;
  const unhighlighted = link.firstChild as Text;
  const separateText = ctx.doc.querySelectorAll("p")[1].firstChild as Text;
  const collapsed = ctx.doc.getSelection();
  collapsed?.removeAllRanges();

  assert.deepEqual(
    resolveRootClick(ctx.root, unhighlighted, {
      selection: collapsed,
      primaryPlainClick: true,
      detail: 1,
    }),
    { kind: "ignore" }
  );

  // When a pointer selection intersects the link, click must be suppressed.
  const activeSel = ctx.doc.getSelection()!;
  activeSel.removeAllRanges();
  activeSel.addRange(ctx.range(unhighlighted, 0, unhighlighted, 6));
  assert.deepEqual(
    resolveRootClick(ctx.root, unhighlighted, {
      selection: activeSel,
      primaryPlainClick: true,
      detail: 1,
    }),
    { kind: "suppress-link" }
  );

  // Keyboard activation (detail: 0) on an unhighlighted link is never suppressed
  // even when a selection exists in the note.
  assert.deepEqual(
    resolveRootClick(ctx.root, link, {
      selection: activeSel,
      primaryPlainClick: true,
      detail: 0,
    }),
    { kind: "ignore" }
  );

  // A selection in a different paragraph that does not touch the link never
  // suppresses clicking the link.
  activeSel.removeAllRanges();
  activeSel.addRange(ctx.range(separateText, 0, separateText, 8));
  assert.deepEqual(
    resolveRootClick(ctx.root, unhighlighted, {
      selection: activeSel,
      primaryPlainClick: true,
      detail: 1,
    }),
    { kind: "ignore" }
  );
});

test("virtual-cursor click on mark moves focus into popover", () => {
  const { doc, root } = mountWithDoc(
    '<p><mark data-highlight-id="h1" role="button" tabindex="0">note</mark></p>'
  );
  const mark = doc.querySelector("mark") as HTMLElement;
  assert.deepEqual(
    resolveRootClick(root, mark, {
      selection: null,
      primaryPlainClick: true,
      detail: 0,
    }),
    { kind: "open-mark", mark, moveFocusIn: true }
  );
});

test("highlight inside non-link button still defers to the button", () => {
  const { doc, root } = mountWithDoc(
    '<p><button type="button"><mark data-highlight-id="h1">Run</mark></button></p>'
  );
  const mark = doc.querySelector("mark") as HTMLElement;
  assert.deepEqual(
    resolveRootClick(root, mark, {
      selection: null,
      primaryPlainClick: true,
      detail: 1,
    }),
    { kind: "ignore" }
  );
});

test("resolves sibling trigger button and focus target for link-only highlights", () => {
  const { doc, root } = mountWithDoc(
    '<p><a href="../two/"><mark data-highlight-id="h-link">Two</mark></a>' +
      '<button type="button" data-no-highlight data-highlight-trigger="h-link"></button> and ' +
      '<mark data-highlight-id="h-mix" tabindex="0" role="button">see </mark>' +
      '<a href="../one/"><mark data-highlight-id="h-mix">One</mark></a></p>'
  );
  const linkMark = doc.querySelector('mark[data-highlight-id="h-link"]') as HTMLElement;
  const trigger = doc.querySelector('[data-highlight-trigger="h-link"]') as HTMLElement;
  const mixFocusMark = doc.querySelector('mark[data-highlight-id="h-mix"][tabindex]') as HTMLElement;

  assert.deepEqual(
    resolveRootClick(root, trigger, {
      selection: null,
      primaryPlainClick: true,
      detail: 0,
    }),
    { kind: "open-mark", mark: linkMark, moveFocusIn: true }
  );

  assert.equal(findHighlightFocusTarget(root, "h-link"), trigger);
  assert.equal(findHighlightFocusTarget(root, "h-mix"), mixFocusMark);
  assert.equal(
    findEnclosingLinkForHighlight(root, mixFocusMark, "h-mix")?.getAttribute("href"),
    "../one/"
  );
  assert.equal(
    findEnclosingLinkForHighlight(root, linkMark, "h-link")?.getAttribute("href"),
    "../two/"
  );
});

test("clamps popover horizontally and flips above when near bottom edge", () => {
  // Near right edge on 390px mobile with 300px wide expanded popover.
  assert.deepEqual(
    computePopoverPosition({
      anchor: { left: 310, top: 200, bottom: 224, width: 60 },
      popoverWidth: 300,
      popoverHeight: 160,
      viewportWidth: 390,
      viewportHeight: 844,
      scrollX: 0,
      scrollY: 120,
    }),
    { left: 82, top: 352 }
  );

  // Near left edge clamps to 8px margin.
  assert.deepEqual(
    computePopoverPosition({
      anchor: { left: 10, top: 200, bottom: 224, width: 30 },
      popoverWidth: 240,
      popoverHeight: 50,
      viewportWidth: 390,
      viewportHeight: 844,
      scrollX: 0,
      scrollY: 0,
    }),
    { left: 8, top: 232 }
  );

  // Near bottom edge flips above the anchor when room exists above.
  assert.deepEqual(
    computePopoverPosition({
      anchor: { left: 120, top: 740, bottom: 764, width: 100 },
      popoverWidth: 280,
      popoverHeight: 160,
      viewportWidth: 1024,
      viewportHeight: 844,
      scrollX: 0,
      scrollY: 50,
    }),
    { left: 30, top: 622 }
  );
});
