from typing import List


class Solution:
    def findDuplicate(self, nums: List[int]) -> int:
        """Find the duplicate without modifying the array."""
        # Floyd's Tortoise and Hare (implicit linked list).
        # Time: O(n), Space: O(1) — does not modify `nums` (rules out sort / hash set).
        #
        # Why treat an array as a linked list?
        # - `len(nums) == n + 1` with values in `[1, n]`, so every value is a valid
        #   index.
        # - View index `i` as a node and `nums[i]` as its `.next` (`i -> nums[i]`).
        # - A duplicate value `d` means at least two indices point to `d`
        #   (`nums[i] == nums[j] == d`), so `d` has in-degree >= 2 -> cycle entrance.
        # - Index `0` is never a value in `[1, n]`, so nothing can point back to `0` ->
        #   `0` is guaranteed to be outside the cycle (a safe head).
        # - Why "exactly 1 repeated number" matters (it may appear 2+ times, e.g.
        #   `[3, 3, 3, 3, 3]`):
        #   1) Because `0` is outside the cycle, the walk from `0` must enter its cycle
        #      at a node with in-degree >= 2 (one arrow from the tail, one from inside
        #      the loop). Having only ONE repeated value `d` makes `d` the unique node
        #      with in-degree >= 2, so `0`'s walk is forced to enter its cycle at `d`
        #      (extra copies beyond 2 just become side branches pointing into `d`).
        #   2) If 2+ distinct values repeated, the graph could have multiple entrances /
        #      disconnected cycles, and starting from `0` would only find the one
        #      reachable from `0`.
        #   3) Because that 1 repeated value can appear >2 times (displacing other
        #      values), naive `sum(nums) - n*(n+1)//2` and XOR tricks fail — Floyd's
        #      (and Binary Search below) still work.
        #
        # Example: nums = [1, 3, 4, 2, 2] -> 0 -> 1 -> 3 -> 2 -> 4 -> 2 -> 4 ...
        # Both index 3 and index 4 point to 2, making 2 the cycle entrance (duplicate).

        # Both start at the same node (`nums[0]`); Phase 2 must start `slow2` here too.
        slow = nums[0]
        fast = nums[0]

        # Phase 1: find a meeting point inside the cycle.
        # - Why `while True:`? Both pointers start equal, so `while slow != fast:` would
        #   exit immediately; Python has no do-while, so we move first, then break.
        # - Why no None / bounds check? Every value is in `[1, n]` and a duplicate is
        #   guaranteed, so pointers can never hit a dead end.
        # - Why speeds 1 and 2 (not arbitrary like 1 and 3)?
        #   1) Relative speed is `2 - 1 = 1`, so `fast` closes the gap by 1 each step
        #      and can never leap over `slow`.
        #   2) The 1:2 ratio makes the Phase 2 lap equation come out to whole laps
        #      (`a + F = kC`); 1:3 gives `a + F = kC/2` (half a lap off when k is odd).
        while True:
            # Pointer hopping (NOT `+= 1` / `+= 2`, which only scans adjacent indices
            # linearly and ignores the cycle):
            # - 1 lookup = 1 hop (`slow = slow.next`)
            # - nested lookup = 2 hops (`fast = fast.next.next`: jump to `nums[fast]`,
            #   then immediately jump from there to `nums[nums[fast]]`)
            slow = nums[slow]
            fast = nums[nums[fast]]
            if slow == fast:
                break

        # Phase 2: leave `slow` at the meeting point, start `slow2` at `nums[0]`, and
        # advance both at speed 1 -> they meet at the cycle entrance.
        #
        # Picture the path as a lasso:
        #   start ──(F steps)──> [Entrance] ──(a steps)──> (Meeting point)
        #                            ^                            |
        #                            └───────(C - a steps)────────┘
        #
        # Why they meet at the entrance (and not earlier):
        # 1) In Phase 1, `slow` walked `S` steps and `fast` walked `2S` steps. Since
        #    they ended on the same node, the extra distance `2S - S = S` must be a
        #    whole number of full laps around the cycle: `S = kC` (k >= 1).
        # 2) Along the lasso, `S = F + a`, so `a + F = kC`.
        # 3) At the meeting point, `slow` is already `a` steps past the entrance.
        #    Walking `F` more steps puts it `a + F = kC` steps past the entrance — an
        #    exact number of full loops, landing right back on the entrance.
        # 4) Meanwhile, `slow2` walks `F` steps from `start` to reach the entrance.
        #    They cannot meet earlier: for the first `F - 1` steps, `slow2` is still
        #    outside the cycle while `slow` is trapped inside it.
        #
        # Example with `a > 0`: nums = [1, 3, 4, 2, 5, 2]
        #   Chain from `nums[0] = 1`: 1 -> 3 -> 2 -> 4 -> 5 -> 2 ... (F = 2, C = 3)
        #   Phase 1: (1, 1) -> (3, 2) -> (2, 5) -> (4, 4)  [meet at 4; a = 1, S = 3]
        #   Phase 2: (slow=4, slow2=1) -> (5, 3) -> (2, 2) [meet at entrance 2]
        slow2 = nums[0]
        while slow != slow2:
            slow = nums[slow]
            slow2 = nums[slow2]

        return slow


# --- Alternatives ---
#
# 1. Binary Search on value range `[1, n]` (Pigeonhole Principle) —
#    O(n log n) time, O(1) space, does not modify `nums`.
#    Slower than Floyd's O(n), but easier to derive from scratch in an interview.
#    Intuition: because only ONE value `d` repeats (say `r >= 2` times, displacing
#    `r - 2` other values), `count(<= mid) > mid` is monotonic: `False` for `mid < d`,
#    and `True` for `mid >= d` (even if all `r - 2` missing values are <= `mid`,
#    `count >= mid - (r - 2) + (r - 1) = mid + 1 > mid`).
#    - `count > mid`  -> too many small values -> duplicate is in `[low, mid]`
#    - `count <= mid` -> lower half is fine    -> duplicate is in `[mid + 1, high]`
#
#    low, high = 1, len(nums) - 1
#    while low < high:
#        mid = (low + high) // 2
#        count = sum(1 for x in nums if x <= mid)
#        if count > mid:
#            high = mid
#        else:
#            low = mid + 1
#    return low


if __name__ == "__main__":
    solution = Solution()

    # Expected: 2
    print(solution.findDuplicate([1, 3, 4, 2, 2]))

    # Expected: 3
    print(solution.findDuplicate([3, 3, 3, 3, 3]))
