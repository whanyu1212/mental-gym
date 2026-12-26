class Node:
    def __init__(
        self,
        val: int,
        next: "Node | None" = None,
        random: "Node | None" = None,
    ):
        self.val = val
        self.next = next
        self.random = random


def copy_random_list(head: Node | None) -> Node | None:
    """Clone a list while preserving each random pointer's target."""
    # Map original Node -> cloned Node for O(1) lookup by object identity (not
    # .val, since values can repeat) instead of scanning the list in O(n) per node.
    # Seeding {None: None} removes every `if curr.next:` / `if curr.random:` guard.
    clones: dict[Node | None, Node | None] = {None: None}

    # Pass 1: allocate the actual cloned Node objects (values only, unlinked).
    # Doing this first guarantees forward/backward/self random targets already exist.
    curr = head
    while curr:
        clones[curr] = Node(curr.val)
        curr = curr.next

    # Pass 2: wire .next and .random on the cloned nodes in place.
    curr = head
    while curr:
        copy = clones[curr]  # reference to the actual clone created in Pass 1
        assert copy is not None
        copy.next = clones[curr.next]
        copy.random = clones[curr.random]
        curr = curr.next

    # All clones are now linked; return the cloned head and discard the dict.
    return clones[head]


if __name__ == "__main__":
    first, second = Node(7), Node(13)
    first.next = second
    second.random = first
    clone = copy_random_list(first)
    assert clone is not None and clone.next is not None

    # The backward link should lead to the cloned head.
    # Expected: True
    print(clone.next.random is clone and clone is not first)

    # Expected: None
    print(copy_random_list(None))
