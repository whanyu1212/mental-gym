"""Tests for src/leetcode/linked_list."""

import pytest
from reverse_linked_list import ListNode
from reverse_linked_list import Solution as ReverseLinkedList


def to_linked(values: list[int]) -> ListNode | None:
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def to_list(head: ListNode | None) -> list[int]:
    values = []
    while head:
        values.append(head.val)
        head = head.next
    return values


@pytest.mark.parametrize(
    "values, expected",
    [
        ([], []),
        ([1], [1]),
        ([1, 2], [2, 1]),
        ([0, 1, 2, 3], [3, 2, 1, 0]),
        ([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]),
    ],
)
def test_reverse_linked_list(values: list[int], expected: list[int]) -> None:
    result = ReverseLinkedList().reverseList(to_linked(values))
    assert to_list(result) == expected
