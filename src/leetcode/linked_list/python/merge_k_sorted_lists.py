from typing import List, Optional


# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Solution:
    def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
        """Merge k sorted linked lists into a single sorted list."""
        # Pairwise divide-and-conquer merge.
        # Time: O(N log k), Space: O(k) for the per-round list of merged heads
        # (where N is total nodes across all lists and k = len(lists)).
        #
        # Merging lists one-by-one into a growing accumulator re-scans early
        # nodes up to k times -> O(N * k). Pairing neighbors halves the number
        # of lists every round, so each node is visited O(log k) times.
        if not lists:
            return None

        while len(lists) > 1:
            merged_lists: List[Optional[ListNode]] = []
            for i in range(0, len(lists), 2):
                l1 = lists[i]
                l2 = lists[i + 1] if (i + 1) < len(lists) else None
                merged_lists.append(self._merge_two_lists(l1, l2))
            lists = merged_lists

        return lists[0]

    def _merge_two_lists(
        self, list1: Optional[ListNode], list2: Optional[ListNode]
    ) -> Optional[ListNode]:
        """Merge two sorted lists in place by relinking existing
        nodes."""
        dummy = tail = ListNode()
        while list1 and list2:
            if list1.val < list2.val:
                tail.next = list1
                list1 = list1.next
            else:
                tail.next = list2
                list2 = list2.next
            tail = tail.next

        tail.next = list1 or list2
        return dummy.next


# --- Alternatives ---
#
# 1. Min-Heap (Priority Queue) — O(N log k) time, O(k) space.
#    Keep the active front of each non-empty list in a heap. Include the list
#    index `i` as a tie-breaker so Python never compares two `ListNode` objects
#    when their `.val`s are equal:
#
#    import heapq
#
#    heap: list[tuple[int, int, ListNode]] = []
#    for i, node in enumerate(lists):
#        if node:
#            heapq.heappush(heap, (node.val, i, node))
#
#    dummy = tail = ListNode()
#    while heap:
#        _, i, node = heapq.heappop(heap)
#        tail.next = node
#        tail = tail.next
#        if node.next:
#            heapq.heappush(heap, (node.next.val, i, node.next))
#    return dummy.next


if __name__ == "__main__":

    def to_linked(values: list[int]) -> Optional[ListNode]:
        head = None
        for value in reversed(values):
            head = ListNode(value, head)
        return head

    def run_case(groups: list[list[int]]) -> list[int]:
        merged = Solution().mergeKLists([to_linked(group) for group in groups])
        result: list[int] = []
        while merged:
            result.append(merged.val)
            merged = merged.next
        return result

    # Expected: [1, 1, 2, 3, 4, 4, 5, 6]
    print(run_case([[1, 4, 5], [1, 3, 4], [2, 6]]))

    # Expected: []
    print(run_case([]))

    # Expected: []
    print(run_case([[]]))
