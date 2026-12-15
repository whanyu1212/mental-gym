# In contrast to a singly linked list, a doubly linked list maintains references
# in two directions. Each node contains references (pointer) to both its successor
# (the next node) and predecessor (the previous node). Although doubly linked lists
# offer more flexibility for traversing in either direction, they also consume more
# memory space.


class ListNode:
    """Bidirectional linked list node class."""

    def __init__(self, data: int):
        self.data: int = data
        self.prev: ListNode | None = None
        self.next: ListNode | None = None


class DoublyLinkedList:
    def __init__(self):
        self.head: ListNode | None = None
        self.tail: ListNode | None = None

    def insert(self, data, position=None):
        if position is not None and position < 0:
            raise IndexError("Position out of range")

        new_node = ListNode(data)
        if position is None or position == 0:
            new_node.next = self.head
            if self.head:
                self.head.prev = new_node
            else:
                self.tail = new_node
            self.head = new_node
            return

        # Move `current` to the predecessor node at index `position - 1`.
        current = self.head
        steps = position - 1
        while current is not None and steps > 0:
            current = current.next
            steps -= 1
        if current is None:
            raise IndexError("Position out of range")

        # Insert the new node between `current` and `current.next`.
        new_node.next = current.next
        new_node.prev = current
        if current.next:
            current.next.prev = new_node
        else:  # Appending past the current tail updates self.tail.
            self.tail = new_node
        current.next = new_node

    def remove(self, data):
        current = self.head
        while current:
            if current.data == data:
                if current.prev:
                    current.prev.next = current.next
                else:
                    self.head = current.next
                if current.next:
                    current.next.prev = current.prev
                else:
                    self.tail = current.prev
                return
            current = current.next

    def access(self, position):
        n = self.size()
        if position < 0 or position >= n:
            raise IndexError("Position out of range")

        if position > n // 2:
            current = self.tail
            for _ in range(n - position - 1):
                current = current.prev
        else:
            current = self.head
            for _ in range(position):
                current = current.next
        return current.data

    def find(self, data):
        current = self.head
        position = 0
        while current:
            if current.data == data:
                return position
            current = current.next
            position += 1
        return -1  # Not found

    def size(self):
        count = 0
        current = self.head
        while current:
            count += 1
            current = current.next
        return count

    def __str__(self):
        values = []
        current = self.head
        while current:
            values.append(str(current.data))
            current = current.next
        return " <-> ".join(values)


# Example usage
if __name__ == "__main__":
    doubly_linked_list = DoublyLinkedList()
    doubly_linked_list.insert(1)
    doubly_linked_list.insert(2)
    doubly_linked_list.insert(3)
    print(doubly_linked_list)
    doubly_linked_list.insert(4, 1)
    print(doubly_linked_list)
    doubly_linked_list.remove(3)
    print(doubly_linked_list)
    doubly_linked_list.access(1)  # 4
    doubly_linked_list.find(2)  # 1
