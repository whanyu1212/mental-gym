"""Design Singly Linked List (NeetCode) using a dummy head and tail
pointer."""

from __future__ import annotations


class ListNode:
    """Singly linked list node."""

    def __init__(self, val: int, next_node: ListNode | None = None) -> None:
        self.val: int = val
        self.next: ListNode | None = next_node


class LinkedList:
    """
    Singly linked list backed by a sentinel (dummy) head and a tail
    pointer.

    Using a dummy head means every real node — including index 0 — has a
    predecessor, so insertHead() and remove(0) need no special head
    branch.
    """

    def __init__(self) -> None:
        # Sentinel node sits at virtual index -1; the first real node is head.next.
        # Invariant: when empty, head.next is None and tail points to head (the dummy).
        self.head: ListNode = ListNode(-1)
        self.tail: ListNode = self.head

    def get(self, index: int) -> int:
        if index < 0:
            return -1

        # Reads skip the dummy node and start at index 0 (self.head.next).
        curr = self.head.next
        i = 0
        while curr:
            if i == index:
                return curr.val
            i += 1
            curr = curr.next
        return -1  # Index out of bounds or list is empty

    def insertHead(self, val: int) -> None:
        new_node = ListNode(val, self.head.next)
        self.head.next = new_node
        # If the list was empty before inserting, the new head is also the tail.
        if new_node.next is None:
            self.tail = new_node

    def insertTail(self, val: int) -> None:
        # Works uniformly even when empty because self.tail starts at the dummy head.
        self.tail.next = ListNode(val)
        self.tail = self.tail.next

    def remove(self, index: int) -> bool:
        if index < 0:
            return False

        # Start at the dummy head (index -1): taking `index` steps lands `curr`
        # on the predecessor so `curr.next` is the target node to unlink.
        i = 0
        curr: ListNode | None = self.head
        while i < index and curr:
            i += 1
            curr = curr.next

        # Both checks matter: `curr is None` means index > length;
        # `curr.next is None` means index == length (or list is empty).
        if curr and curr.next:
            # If deleting the last node, move tail back to its predecessor.
            # When deleting the sole node, curr is the dummy head, restoring
            # the empty-list invariant (self.tail is self.head).
            if curr.next is self.tail:
                self.tail = curr
            curr.next = curr.next.next
            return True
        return False

    def getValues(self) -> list[int]:
        curr = self.head.next
        res: list[int] = []
        while curr:
            res.append(curr.val)
            curr = curr.next
        return res


if __name__ == "__main__":
    linked_list = LinkedList()
    linked_list.insertHead(1)
    linked_list.insertTail(2)
    linked_list.insertHead(0)
    print(linked_list.getValues())  # [0, 1, 2]
    print(linked_list.get(1))  # 1
    print(linked_list.remove(1))  # True
    print(linked_list.getValues())  # [0, 2]
