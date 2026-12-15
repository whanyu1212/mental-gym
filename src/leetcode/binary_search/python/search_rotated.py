from typing import List


class Solution:
    def search(self, nums: List[int], target: int) -> int:
        left, right = 0, len(nums) - 1

        # Both bounds are inclusive, so a single remaining index still gets checked.
        while left <= right:
            mid = (left + right) // 2
            value = nums[mid]

            if value == target:
                return mid

            if nums[left] <= value:
                # The left half is sorted, including when left == mid.
                if nums[left] <= target < value:
                    right = mid - 1
                else:
                    left = mid + 1
            else:
                # The rotation is on the left, so the right half is sorted.
                if value < target <= nums[right]:
                    left = mid + 1
                else:
                    right = mid - 1

        return -1
