from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def addTwoNumbers(
        self, l1: Optional[ListNode], l2: Optional[ListNode]
    ) -> Optional[ListNode]:
        """Add two numbers stored least significant digit first."""
        dummy = curr = ListNode(0)
        carry = 0

        while l1 or l2 or carry:
            v1 = l1.val if l1 else 0
            v2 = l2.val if l2 else 0

            carry, digit = divmod(v1 + v2 + carry, 10)
            curr.next = ListNode(digit)
            curr = curr.next

            l1 = l1.next if l1 else None
            l2 = l2.next if l2 else None

        return dummy.next


if __name__ == "__main__":

    def digits(node: ListNode | None) -> list[int]:
        result = []
        while node:
            result.append(node.val)
            node = node.next
        return result

    solution = Solution()
    left = ListNode(2, ListNode(4, ListNode(3)))  # 342
    right = ListNode(5, ListNode(6, ListNode(4)))  # 465

    # Expected: [7, 0, 8]
    print(digits(solution.addTwoNumbers(left, right)))

    # Expected: [0, 0, 1]
    print(digits(solution.addTwoNumbers(ListNode(9, ListNode(9)), ListNode(1))))
