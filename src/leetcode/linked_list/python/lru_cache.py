class Node:
    def __init__(self, key: int, val: int):
        # Back-reference into `self.cache`: the dict maps `key -> Node`, while
        # `node.key` maps `Node -> key` so evicting `left.next` can delete its
        # matching dict entry (`del self.cache[lru.key]`) in O(1).
        self.key = key
        self.val = val
        self.prev: Node | None = None
        self.next: Node | None = None


class LRUCache:
    """
    Least Recently Used (LRU) cache with O(1) get and put.

    Design intuition:
    - Hash map (`key -> Node`): provides O(1) random access directly to a node
      in the list, avoiding an O(n) linear scan.
    - Doubly linked list: encodes recency by position (no timestamps needed).
      Must be *doubly* linked so that once the hash map drops us on a node in
      the middle, `node.prev` lets us unlink it in O(1) without walking from
      the head.
    - Orientation convention: `left.next` is LRU (eviction end) and `right.prev`
      is MRU (fresh end). Flipping head/tail is equally valid as long as
      promotion and eviction happen at opposite ends.
    """

    def __init__(self, capacity: int):
        """
        Initialize the cache with a fixed positive capacity.

        Args:
            capacity: Maximum number of key-value pairs the cache can hold.
        """
        self.capacity = capacity
        self.cache: dict[int, Node] = {}

        # Dummy boundary sentinels linked up front (`left <-> right` = empty list):
        # because `right.prev` already points to `left`, the very first insert
        # lands cleanly between them, and removing the last real node stitches
        # them back together. Every real node is always a "middle" node with
        # non-None neighbors, eliminating empty/1-node/head/tail special cases.
        self.left = Node(0, 0)
        self.right = Node(0, 0)
        self.left.next = self.right
        self.right.prev = self.left

    def _remove(self, node: Node) -> None:
        """Unlink `node` from its current position in the doubly linked
        list."""
        # Why doubly linked: the hash map jumps straight to `node` (not its
        # predecessor). `node.prev` lets us stitch `prev -> next` in O(1); a
        # singly linked list would have to walk from the head in O(n) to find it.
        prev_node, next_node = node.prev, node.next
        assert prev_node is not None and next_node is not None
        prev_node.next = next_node
        next_node.prev = prev_node

    def _insert_mru(self, node: Node) -> None:
        """Insert `node` right before `self.right` (most recently used
        position)."""
        # Position in the list *is* recency: pushing active nodes to the right
        # causes untouched nodes to drift leftward toward `left.next` (LRU).
        prev_node = self.right.prev
        assert prev_node is not None
        prev_node.next = node
        node.prev = prev_node
        node.next = self.right
        self.right.prev = node

    def get(self, key: int) -> int:
        """
        Return the value for `key` if present, else -1; refreshes
        recency.

        Args:
            key: The cache key to look up.

        Returns:
            The stored integer value, or -1 if `key` is not in the cache.
        """
        if key not in self.cache:
            return -1

        # Reading counts as "using" the key: promote it to MRU so hot keys
        # don't stay on the left and get evicted like a plain FIFO queue.
        node = self.cache[key]
        self._remove(node)
        self._insert_mru(node)
        return node.val

    def put(self, key: int, value: int) -> None:
        """
        Insert or update `key` with `value`, evicting the LRU key if
        over capacity.

        Args:
            key: The cache key to store.
            value: The integer value to associate with `key`.
        """
        if key in self.cache:
            # Updating an existing key also counts as using it: unlink the old
            # node first so the updated node can be inserted at the MRU end.
            self._remove(self.cache[key])

        node = Node(key, value)
        self.cache[key] = node
        self._insert_mru(node)

        if len(self.cache) > self.capacity:
            # Because every get/put promotes to `right`, `left.next` is
            # guaranteed to be the least recently used node—no search needed.
            lru = self.left.next
            assert lru is not None and lru is not self.right
            self._remove(lru)
            # `left.next` gives us a Node (not a key), so `lru.key` bridges
            # back to the dict to keep both structures in sync in O(1).
            del self.cache[lru.key]


if __name__ == "__main__":
    # Standard LeetCode 146 example (capacity = 2)
    cache = LRUCache(2)
    cache.put(1, 10)
    cache.put(2, 20)
    # Expected: 10 (refreshes key 1 to MRU; key 2 becomes LRU)
    print(cache.get(1))
    cache.put(3, 30)  # evicts key 2
    # Expected: -1
    print(cache.get(2))
    cache.put(4, 40)  # evicts key 1
    # Expected: -1
    print(cache.get(1))
    # Expected: 30
    print(cache.get(3))
    # Expected: 40
    print(cache.get(4))

    # Updating an existing key refreshes recency without evicting
    update_cache = LRUCache(2)
    update_cache.put(1, 1)
    update_cache.put(2, 2)
    update_cache.put(1, 100)  # updates key 1 and makes it MRU; key 2 becomes LRU
    update_cache.put(3, 3)  # evicts key 2, keeps key 1
    # Expected: 100, -1, 3
    print(update_cache.get(1), update_cache.get(2), update_cache.get(3))
