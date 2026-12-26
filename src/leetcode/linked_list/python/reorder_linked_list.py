from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def reorderList(self, head: Optional[ListNode]) -> None:
        if head is None:
            return

        slow, fast = head, head.next
        while fast and fast.next:
            assert slow.next is not None
            slow = slow.next
            fast = fast.next.next

        second = slow.next
        slow.next = None  # Split the halves before reversing the second one.

        prev: ListNode | None = None

        while second:
            nxt = second.next
            second.next = prev
            prev = second
            second = nxt

        first, second = head, prev

        while second:
            assert first is not None  # The first half is at least as long.
            tmp1, tmp2 = first.next, second.next
            first.next = second
            second.next = tmp1
            first, second = tmp1, tmp2
