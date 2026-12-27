from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def reorderList(self, head: Optional[ListNode]) -> None:
        """Interleave the front and back of the list in place."""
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


if __name__ == "__main__":

    def run_case(values: list[int]) -> list[int]:
        head = None
        for value in reversed(values):
            head = ListNode(value, head)

        Solution().reorderList(head)
        result = []
        while head:
            result.append(head.val)
            head = head.next
        return result

    # Expected: [1, 4, 2, 3]
    print(run_case([1, 2, 3, 4]))

    # Expected: [1, 5, 2, 4, 3]
    print(run_case([1, 2, 3, 4, 5]))
