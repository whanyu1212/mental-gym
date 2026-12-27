from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        """Remove the nth node from the end of the list in one pass."""
        # Fixed-gap two pointers with a dummy head.
        # Time: O(n), Space: O(1) — single pass, no length pre-count needed.
        #
        # Starting `left` on `dummy` (one step before `head`) creates a gap of
        # `n + 1` once `right` advances `n` steps. When `right` reaches `None`,
        # `left` lands on the predecessor of the target node — including when
        # removing `head`.
        dummy = ListNode(0, head)
        left = dummy
        right = head

        for _ in range(n):
            if right is None:
                return dummy.next
            right = right.next

        while right:
            assert left is not None
            left = left.next
            right = right.next

        if left is not None and left.next is not None:
            left.next = left.next.next

        return dummy.next


if __name__ == "__main__":

    def run_case(values: list[int], n: int) -> list[int]:
        head = None
        for value in reversed(values):
            head = ListNode(value, head)

        node = Solution().removeNthFromEnd(head, n)
        result: list[int] = []
        while node:
            result.append(node.val)
            node = node.next
        return result

    # Expected: [1, 2, 3, 5]
    print(run_case([1, 2, 3, 4, 5], 2))

    # Expected: []
    print(run_case([1], 1))

    # Expected: [1]
    print(run_case([1, 2], 1))

    # Expected: [2]
    print(run_case([1, 2], 2))
