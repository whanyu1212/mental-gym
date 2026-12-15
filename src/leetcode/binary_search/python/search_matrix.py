from typing import List


class Solution:
    def searchMatrix(self, matrix: List[List[int]], target: int) -> bool:
        rows, cols = len(matrix), len(matrix[0])

        # Reading row by row gives one sorted sequence with inclusive bounds.
        low, high = 0, rows * cols - 1

        while low <= high:
            mid = (low + high) // 2
            # The quotient counts complete rows, and the remainder is the column.
            row, col = divmod(mid, cols)
            value = matrix[row][col]

            if value == target:
                return True

            # Keep the half where the target could still appear, excluding mid.
            if value < target:
                low = mid + 1
            else:
                high = mid - 1

        return False
