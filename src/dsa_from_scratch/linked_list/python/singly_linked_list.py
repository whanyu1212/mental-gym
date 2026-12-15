# A linked list is a linear data structure in which each element is a node object,
# and the nodes are interconnected through "references". These references hold the
# memory addresses of subsequent nodes, enabling navigation from one node to the next.


class ListNode:
    """Linked list node class."""

    def __init__(self, data: int):
        self.data: int = data  # Node value
        self.next: ListNode | None = None  # Reference to the next node


class SinglyLinkedList:
    def __init__(self) -> None:
        """Initialize an empty singly linked list with head set to
        None."""
        # Use None (rather than a sentinel/dummy node) so empty lists allocate
        # no extra node and reads start directly at self.head. The trade-off is
        # explicit index-0 handling in insert() and remove().
        self.head: ListNode | None = None

    def insert(self, data: int, position: int | None = None) -> None:
        if position is not None and position < 0:
            raise IndexError("Position out of range")

        new_node = ListNode(data)
        # Without a sentinel head, position 0 has no predecessor to rewire.
        if position is None or position == 0:
            new_node.next = self.head
            self.head = new_node
            return

        # Stop at position - 1 so `current` is the predecessor of the new node.
        current = self.head
        for _ in range(position - 1):
            if current is None:
                raise IndexError("Position out of range")
            current = current.next
        if current is None:
            raise IndexError("Position out of range")

        new_node.next = current.next
        current.next = new_node

    def remove(self, data: int) -> None:
        if self.head is None:
            return

        # Without a sentinel head, removing the first node must rebind self.head.
        if self.head.data == data:
            self.head = self.head.next
            return

        # Inspect `current.next` so `current` stays one step behind the target.
        current = self.head
        while current.next:
            if current.next.data == data:
                current.next = current.next.next
                return
            current = current.next

    def access(self, position: int) -> int:
        if position < 0:
            raise IndexError("Position out of range")

        current = self.head
        for _ in range(position):
            if current is None:
                raise IndexError("Position out of range")
            current = current.next
        if current is None:
            raise IndexError("Position out of range")
        return current.data

    def find(self, data: int) -> int:
        current = self.head
        position = 0
        while current:
            if current.data == data:
                return position
            current = current.next
            position += 1
        return -1  # Not found

    def __str__(self) -> str:
        values = []
        current = self.head
        while current:
            values.append(str(current.data))
            current = current.next
        return " -> ".join(values)


# Example usage
if __name__ == "__main__":
    # Initialize a singly linked list
    # The head node is None at the start
    singly_linked_list = SinglyLinkedList()
    # Insert elements
    singly_linked_list.insert(1)
    singly_linked_list.insert(2)
    singly_linked_list.insert(3)
    singly_linked_list.insert(4)
    # Print the linked list
    print(singly_linked_list)  # 4 -> 3 -> 2 -> 1
    singly_linked_list.insert(5, 2)
    print(singly_linked_list)  # 4 -> 3 -> 5 -> 2 -> 1
    singly_linked_list.remove(3)
    print(singly_linked_list)  # 4 -> 5 -> 2 -> 1
    print(singly_linked_list.access(2))  # 2
    print(singly_linked_list.find(5))  # 1
