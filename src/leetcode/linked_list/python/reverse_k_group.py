from typing import Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def reverseKGroup(self, head: Optional[ListNode], k: int) -> Optional[ListNode]:
        """
        Reverse each full group of k nodes in place.

        Leave a short final group unchanged. For k >= 1, this takes O(n)
        time and O(1) extra space.
        """
        # The dummy gives even the first group a predecessor.
        dummy = ListNode(next=head)
        before = dummy

        while before.next is not None:
            # We already have one node. Check the next k - 1 links before
            # changing anything so a short final group stays intact.
            first = before.next
            kth = first
            for _ in range(1, k):
                if kth.next is None:
                    return dummy.next
                kth = kth.next

            after = kth.next

            # Trace k = 3. The brackets mark the group we're about to reverse.
            #
            # First pass
            #   dummy  →  [1 → 2 → 3]  →  4 → 5 → 6 → 7
            #     ↑        ↑       ↑      ↑
            #   before   first    kth   after
            #
            # Second pass, after reversing and reconnecting the first group
            #   dummy → 3 → 2 → 1  →  [4 → 5 → 6]  →  7
            #                   ↑      ↑       ↑      ↑
            #                before  first    kth   after

            # Follow the second pass below. The first flip must make 4 → 7,
            # so start prev at the node just beyond the group.
            prev = after
            curr = first

            # Each row shows the chains reachable from prev and curr.
            # Both columns share the same node 7.
            #
            #   Start     prev → 7                curr → 4 → 5 → 6 → 7
            #   Flip 4    prev → 4 → 7            curr → 5 → 6 → 7
            #   Flip 5    prev → 5 → 4 → 7        curr → 6 → 7
            #   Flip 6    prev → 6 → 5 → 4 → 7    curr → 7 (stop at after)
            while curr is not None and curr is not after:
                nxt = curr.next  # Save the successor before overwriting curr.next.
                curr.next = prev
                prev = curr
                curr = nxt

            # The group is reversed, but node 1 still points to 4.
            #
            #                  prev → 6 → 5
            #                             ↓
            #   dummy → 3 → 2 → 1 ──────→ 4 → 7
            #
            # Reconnect the prefix by changing 1 → 4 into 1 → 6.
            before.next = prev

            #   dummy → 3 → 2 → 1  →  [6 → 5 → 4]  →  7
            #                   ↑      ↑       ↑      ↑
            #                before  prev    first  after
            #
            # The old head (4) is now the tail, just before the next group.
            before = first

            #   dummy → 3 → 2 → 1 → 6 → 5 → 4  →  [7] → None
            #                               ↑
            #                            before
            # The next lookahead finds only 7, so it stays in place.

        return dummy.next


if __name__ == "__main__":

    def run_case(values: list[int], k: int) -> list[int]:
        head = None
        for value in reversed(values):
            head = ListNode(value, head)

        node = Solution().reverseKGroup(head, k)
        result: list[int] = []
        while node:
            if len(result) == len(values):
                raise AssertionError("Check the links for a cycle")
            result.append(node.val)
            node = node.next
        return result

    # Expected: [2, 1, 4, 3, 5]
    print(run_case([1, 2, 3, 4, 5], 2))
    # Expected: [3, 2, 1, 4, 5]
    print(run_case([1, 2, 3, 4, 5], 3))
    # Expected: [3, 2, 1]
    print(run_case([1, 2, 3], 3))
