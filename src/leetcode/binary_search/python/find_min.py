from typing import List


class Solution:
    def findMin(self, nums: List[int]) -> int:
        left, right = 0, len(nums) - 1

        # The minimum stays within the inclusive range from left to right.
        while left < right:
            mid = (left + right) // 2

            if nums[mid] > nums[right]:
                # The values drop somewhere after mid, so the minimum is to its right.
                left = mid + 1
            else:
                # The range from mid to right is sorted, so mid could be the minimum.
                right = mid

        return nums[left]
