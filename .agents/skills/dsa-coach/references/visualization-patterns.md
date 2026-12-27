# Visualization patterns

Choose the picture that answers the learner's current question. A single
transition can be enough. Use the actual loop bounds and update order.

| Pattern | What to draw | What the drawing should explain |
| --- | --- | --- |
| Linked list | Node identities, arrows, and saved references before and after a write | Which nodes remain reachable from each pointer? |
| Two pointers | One indexed row with both cursors and the eliminated range | Why can we discard that side? |
| Sliding window | Brackets around the active range and the counts or sum beside it | What broke the window condition and what restored it? |
| Binary search | Candidate interval, midpoint, and discarded indices | Is the midpoint still a candidate? Is the right bound included? |
| Stack | Bottom to top, with the top marked and each pop visible | Which pending item did this input resolve? |
| Tree or recursion | Current path, suspended calls, and returned values | What does the parent still need from each child? |
| Graph traversal | Current node, queue or stack, and discovered set | When does a node become discovered and can it enter the frontier twice? |
| Dynamic programming | State definition, base cases, and arrows into one computed cell | Which earlier results make this cell computable now? |
| Backtracking | Choice, recursive call, and restored path before the sibling branch | Which state must be undone and which results must survive? |

## Sliding window example

Find the longest substring without repeated characters in `abba`. Keep
`right` fixed while removing characters from the left.

```text
Index          0 1 2 3
Expand        [a b b]a     a=1  b=2   duplicate b
Remove a       a[b b]a     a=0  b=2   still invalid
Remove b       a b[b]a     a=0  b=1   valid again
```

Removing one character may leave the duplicate in place. That's why this
version shrinks with a loop. A solution that jumps to a saved index needs
a different trace.

## Binary search example

Find the first index whose value is at least 5 in `[1, 3, 5, 5, 9]`. This
version searches a half-open range `[lo, hi)`. The answer can equal `hi`.

```text
Index        0   1   2   3   4
Value        1   3   5   5   9

lo  hi  mid  Decision
 0   5    2  5 qualifies. Keep index 2 as the upper bound.
 0   2    1  3 is too small. Discard indices 0 and 1.
 2   2    –  Stop. The first qualifying index is 2.
```

Ask what would go wrong if the first update used `hi = mid - 1`. Here
that would skip the first qualifying index. Match the explanation to the
learner's interval convention.
