from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def hasCycle(self, head: Optional[ListNode]) -> bool:
        """Check whether following next pointers revisits a node."""
        slow = head
        fast = head
        while slow and fast and fast.next:
            slow = slow.next
            fast = fast.next.next
            if slow == fast:
                return True

        return False


if __name__ == "__main__":
    solution = Solution()
    tail = ListNode(3)
    middle = ListNode(2, tail)
    head = ListNode(1, middle)

    # Expected: False
    print(solution.hasCycle(head))

    tail.next = middle  # 1 → 2 → 3 → 2 → ...
    # Expected: True
    print(solution.hasCycle(head))
