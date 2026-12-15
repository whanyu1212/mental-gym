"""Tests for src/leetcode/binary_search."""

import pytest
from find_min import Solution as FindMin
from koko_eating_bananas import Solution as KokoEatingBananas
from search import Solution as BinarySearch
from search_matrix import Solution as SearchMatrix
from search_rotated import Solution as SearchRotated


@pytest.mark.parametrize(
    "nums, target, expected",
    [
        ([-1, 0, 3, 5, 9, 12], 9, 4),
        ([-1, 0, 3, 5, 9, 12], 2, -1),
        ([5], 5, 0),
        ([5], -5, -1),
        ([1, 3, 5], 1, 0),
        ([1, 3, 5], 5, 2),
    ],
)
def test_binary_search(nums: list[int], target: int, expected: int) -> None:
    assert BinarySearch().search(nums, target) == expected


@pytest.mark.parametrize(
    "matrix, target, expected",
    [
        ([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 3, True),
        ([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 13, False),
        ([[1]], 1, True),
        ([[1]], 2, False),
        ([[1, 3], [5, 7]], 7, True),
        ([[1, 3], [5, 7]], 0, False),
    ],
)
def test_search_matrix(matrix: list[list[int]], target: int, expected: bool) -> None:
    assert SearchMatrix().searchMatrix(matrix, target) is expected


@pytest.mark.parametrize(
    "piles, h, expected",
    [
        ([3, 6, 7, 11], 8, 4),
        ([30, 11, 23, 4, 20], 5, 30),
        ([30, 11, 23, 4, 20], 6, 23),
        ([1], 1, 1),
        ([100], 100, 1),
    ],
)
def test_min_eating_speed(piles: list[int], h: int, expected: int) -> None:
    assert KokoEatingBananas().minEatingSpeed(piles, h) == expected


@pytest.mark.parametrize(
    "nums, expected",
    [
        ([3, 4, 5, 1, 2], 1),
        ([4, 5, 6, 7, 0, 1, 2], 0),
        ([11, 13, 15, 17], 11),
        ([1], 1),
        ([2, 1], 1),
    ],
)
def test_find_min(nums: list[int], expected: int) -> None:
    assert FindMin().findMin(nums) == expected


@pytest.mark.parametrize(
    "nums, target, expected",
    [
        ([1], 1, 0),
        ([1], 0, -1),
        ([3, 1], 1, 1),
        ([4, 5, 6, 7, 0, 1, 2], 5, 1),
        ([4, 5, 6, 7, 0, 1, 2], 0, 4),
        ([5, 1, 2, 3, 4], 4, 4),
        ([5, 1, 2, 3, 4], 0, -1),
    ],
)
def test_search_rotated(nums: list[int], target: int, expected: int) -> None:
    assert SearchRotated().search(nums, target) == expected
