from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def mergeTwoLists(
        self, list1: Optional[ListNode], list2: Optional[ListNode]
    ) -> Optional[ListNode]:
        """Merge two sorted lists by relinking their existing nodes."""
        # Sentinel (dummy) + tail-cursor merge.
        # Time: O(m + n), Space: O(1) — reuses existing nodes in place.
        if not list1:
            return list2
        if not list2:
            return list1

        # `dummy` and `node` point to the SAME sentinel ListNode(-1) object:
        # - `dummy` stays anchored at the front so we can return `dummy.next`.
        # - `node` walks forward as the tail cursor of the merged list.
        dummy = node = ListNode(-1)
        while list1 and list2:
            if list1.val < list2.val:
                # On the 1st iteration, `node` and `dummy` reference the same object,
                # so mutating `node.next` also sets `dummy.next` to the true head.
                node.next = list1
                list1 = list1.next
            else:
                node.next = list2
                list2 = list2.next
            # Move only the `node` cursor forward; `dummy` remains on the sentinel.
            node = node.next

        # One list is now exhausted; splice on the remaining sorted tail of the other.
        node.next = list1 or list2

        # Skip the placeholder sentinel and return the head of the merged list.
        return dummy.next


if __name__ == "__main__":
    solution = Solution()
    left = ListNode(1, ListNode(4))
    right = ListNode(1, ListNode(3))
    merged = solution.mergeTwoLists(left, right)
    values = []
    while merged:
        values.append(merged.val)
        merged = merged.next

    # Expected: [1, 1, 3, 4]
    print(values)

    # Expected: None
    print(solution.mergeTwoLists(None, None))
