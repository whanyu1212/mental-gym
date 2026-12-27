from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        """Reverse a singly linked list in place."""
        # "Dealing cards" mental model: pop from the remaining list (head)
        # and push onto the front of the reversed list (reversed_head).
        # Time: O(n), Space: O(1)
        reversed_head = None
        while head:
            node = head
            head = head.next  # pop from remaining
            node.next = reversed_head  # push onto reversed
            reversed_head = node
        return reversed_head


# --- Alternatives ---
#
# 1. Classic three-pointer (prev / curr / temp) — O(n) time, O(1) space
#    prev, curr = None, head
#    while curr:
#        temp = curr.next
#        curr.next = prev
#        prev = curr
#        curr = temp
#    return prev
#
# 2. Python tuple assignment — O(n) time, O(1) space
#    Concise, but target order matters: `curr.next` must precede `curr`
#    because Python assigns left-to-right (rebinding `curr` first would
#    write `.next` on the wrong node).
#    prev, curr = None, head
#    while curr:
#        curr.next, prev, curr = prev, curr, curr.next
#    return prev
#
# 3. Recursive ("reverse the rest, then attach head to the tail") —
#    O(n) time, O(n) call stack space (can hit recursion limit on long lists)
#    if not head or not head.next:
#        return head
#    new_head = self.reverseList(head.next)
#    head.next.next = head  # next node now points back to head
#    head.next = None       # break old forward link to avoid a cycle
#    return new_head


if __name__ == "__main__":

    def run_case(values: list[int]) -> list[int]:
        head = None
        for value in reversed(values):
            head = ListNode(value, head)

        node = Solution().reverseList(head)
        result: list[int] = []
        while node:
            result.append(node.val)
            node = node.next
        return result

    # Expected: [5, 4, 3, 2, 1]
    print(run_case([1, 2, 3, 4, 5]))

    # Expected: [2, 1]
    print(run_case([1, 2]))

    # Expected: []
    print(run_case([]))
