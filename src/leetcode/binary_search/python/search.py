from typing import List


class Solution:
    def search(self, nums: List[int], target: int) -> int:
        low, high = 0, len(nums) - 1

        # If the target exists, its index is between low and high, inclusive.
        while low <= high:
            mid = (low + high) // 2
            value = nums[mid]

            if value == target:
                return mid

            if value < target:
                # Everything at or to the left of mid is too small.
                low = mid + 1
            else:
                # Everything at or to the right of mid is too large.
                high = mid - 1

        return -1
