from typing import List


class Solution:
    def minEatingSpeed(self, piles: List[int], h: int) -> int:
        # Speed 1 is the slowest, and max(piles) finishes each pile in one hour.
        low, high = 1, max(piles)

        while low < high:
            speed = (low + high) // 2
            # Round up each pile's hours because Koko can't switch piles mid-hour.
            hours = sum((pile + speed - 1) // speed for pile in piles)

            if hours <= h:
                # This speed works and could be the minimum.
                high = speed
            else:
                # This speed and every slower speed take too long.
                low = speed + 1

        return low
