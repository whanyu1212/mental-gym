# Teaching examples

Use the depth the learner requested. Each example teaches a different part
of `reverse_k_group` with `k = 3`.

## Reading the problem

The node definition gives us `val` and `next`. We can walk forward. If we need
the predecessor later, we have to remember it ourselves. A local variable
called `prev` doesn't add a backward link to the node.

```text
Input     [1 → 2 → 3] → [4 → 5]
Expected  [3 → 2 → 1] → [4 → 5]
```

Why do 4 and 5 stay in that order? Only complete groups count. That gives us
a reason to look ahead before we change a single link.

## A hint or a drill

For a hint, ask “In ordinary list reversal, the old head ends up pointing to
None. Where should the old head point if another group follows it?” Stop there.

For a scaffold, leave the decision in the learner's hands. For example, given
the group boundaries, the reversal section could start like this.

```python
curr = first
# TODO: What should the first link point to when this group is reversed?
while curr is not None and curr is not after:
    # TODO: Which node would you lose if you changed curr.next immediately?
    raise NotImplementedError("Reverse one node and advance")
```

## When reconnection is confusing

Start on the second pass. Now the predecessor is a real node, so we can see
exactly which link the inner loop never touches.

```text
dummy → 3 → 2 → 1  →  [4 → 5 → 6]  →  7
                ↑      ↑       ↑      ↑
             before  first    kth   after
```

We want four links to change. The loop writes to nodes 4, 5, and 6. Who
changes the link out of node 1?

Node 4 will be the tail. We want 4 → 7, so start `prev` at `after` (7)
and `curr` at `first` (4).

Follow the first flip. Save 5 in `nxt` while 4 still points to it. Write
`curr.next = prev` to make 4 point to 7. Now `prev = curr` moves the name
`prev` to node 4. That assignment leaves every link exactly as it was.
Advance `curr` to the saved node 5.

```text
             Reversed part          Remaining part
Start        prev → 7               curr → 4 → 5 → 6 → 7
Flip 4       prev → 4 → 7           curr → 5 → 6 → 7
Flip 5       prev → 5 → 4 → 7       curr → 6 → 7
Flip 6       prev → 6 → 5 → 4 → 7   curr → 7
```

Both columns reach the same node 7. When `curr` reaches `after`, stop.
Try walking from `dummy` now. You reach 1, then 4, then 7. Nodes 6 and 5
are still reachable through `prev`. The missing link is the one out of 1.

## What to keep in a finished solution

```python
# Second group, k = 3. Node 1 still bypasses the new head.
#
#                  prev → 6 → 5
#                             ↓
#   dummy → 3 → 2 → 1 ──────→ 4 → 7
#
# Change 1 → 4 to 1 → 6 so the prefix reaches the reversed group.
before.next = prev

#   dummy → 3 → 2 → 1  →  [6 → 5 → 4]  →  7
#                   ↑      ↑       ↑      ↑
#                before  prev    first  after
#
# The old head (4) is the tail, just before the next group.
before = first
```

The first assignment changes a link. The second moves a variable. With only
7 left, the next lookahead fails before any link changes.
