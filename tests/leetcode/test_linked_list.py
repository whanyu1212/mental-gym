"""Tests for src/leetcode/linked_list."""

from typing import TypeVar

import pytest
from add_two_numbers import ListNode as DigitNode
from add_two_numbers import Solution as AddTwoNumbers
from copy_list_w_random_pointer import Node as RandomNode
from copy_list_w_random_pointer import Solution as CopyRandomList
from find_duplicate import Solution as FindDuplicate
from has_cycle import ListNode as CycleNode
from has_cycle import Solution as HasCycle
from lru_cache import LRUCache
from merge_k_sorted_lists import ListNode as MergeKNode
from merge_k_sorted_lists import Solution as MergeKLists
from merge_sorted_list import ListNode as MergeNode
from merge_sorted_list import Solution as MergeTwoLists
from remove_nth_node_from_end_of_list import ListNode as RemoveNthNode
from remove_nth_node_from_end_of_list import Solution as RemoveNthFromEnd
from reorder_linked_list import ListNode as ReorderNode
from reorder_linked_list import Solution as ReorderList
from reverse_k_group import ListNode as GroupNode
from reverse_k_group import Solution as ReverseKGroup
from reverse_linked_list import ListNode
from reverse_linked_list import Solution as ReverseLinkedList

NodeT = TypeVar(
    "NodeT", ListNode, DigitNode, MergeNode, MergeKNode, RemoveNthNode, ReorderNode
)


def to_linked(values: list[int], node_type: type[NodeT]) -> NodeT | None:
    head = None
    for value in reversed(values):
        head = node_type(value, head)
    return head


def to_list(
    head: ListNode
    | DigitNode
    | MergeNode
    | MergeKNode
    | RemoveNthNode
    | ReorderNode
    | None,
) -> list[int]:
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
    result = ReverseLinkedList().reverseList(to_linked(values, ListNode))
    assert to_list(result) == expected


@pytest.mark.parametrize(
    "left, right, expected",
    [
        ([2, 4, 3], [5, 6, 4], [7, 0, 8]),
        ([9, 9], [1], [0, 0, 1]),
        ([0], [0], [0]),
    ],
)
def test_add_two_numbers(left: list[int], right: list[int], expected: list[int]) -> None:
    result = AddTwoNumbers().addTwoNumbers(
        to_linked(left, DigitNode), to_linked(right, DigitNode)
    )
    assert to_list(result) == expected


@pytest.mark.parametrize(
    "left, right, expected",
    [
        ([], [], []),
        ([], [1], [1]),
        ([1], [], [1]),
        ([1, 2, 4], [1, 3, 4], [1, 1, 2, 3, 4, 4]),
    ],
)
def test_merge_two_lists(left: list[int], right: list[int], expected: list[int]) -> None:
    result = MergeTwoLists().mergeTwoLists(
        to_linked(left, MergeNode), to_linked(right, MergeNode)
    )
    assert to_list(result) == expected


@pytest.mark.parametrize(
    "values, expected",
    [([], []), ([1], [1]), ([1, 2, 3, 4], [1, 4, 2, 3]), ([1, 2, 3], [1, 3, 2])],
)
def test_reorder_list(values: list[int], expected: list[int]) -> None:
    head = to_linked(values, ReorderNode)
    ReorderList().reorderList(head)
    assert to_list(head) == expected


@pytest.mark.parametrize("size, entry", [(0, None), (3, None), (1, 0), (4, 1)])
def test_has_cycle(size: int, entry: int | None) -> None:
    nodes = [CycleNode(1) for _ in range(size)]
    for left, right in zip(nodes, nodes[1:]):
        left.next = right
    if entry is not None:
        nodes[-1].next = nodes[entry]
    assert HasCycle().hasCycle(nodes[0] if nodes else None) is (entry is not None)


@pytest.mark.parametrize(
    "nums, expected", [([1, 3, 4, 2, 2], 2), ([3, 3, 3, 3, 3], 3), ([1, 1], 1)]
)
def test_find_duplicate(nums: list[int], expected: int) -> None:
    original = nums.copy()
    assert FindDuplicate().findDuplicate(nums) == expected
    assert nums == original


@pytest.mark.parametrize("targets", [[], [None], [0], [2, None, 0]])
def test_copy_random_list(targets: list[int | None]) -> None:
    # Equal values force the copy to distinguish nodes by identity.
    nodes = [RandomNode(7) for _ in targets]
    for left, right in zip(nodes, nodes[1:]):
        left.next = right
    for node, target in zip(nodes, targets):
        node.random = nodes[target] if target is not None else None

    copy = CopyRandomList().copyRandomList(nodes[0] if nodes else None)
    clones = []
    for original in nodes:
        assert copy is not None and copy not in nodes
        assert copy.val == original.val
        clones.append(copy)
        copy = copy.next
    assert copy is None
    for clone, target in zip(clones, targets):
        assert clone.random is (clones[target] if target is not None else None)


@pytest.mark.parametrize(
    "values, n, expected",
    [
        ([1, 2, 3, 4, 5], 2, [1, 2, 3, 5]),
        ([1], 1, []),
        ([1, 2], 1, [1]),
        ([1, 2], 2, [2]),
        ([], 1, []),
    ],
)
def test_remove_nth_from_end(values: list[int], n: int, expected: list[int]) -> None:
    result = RemoveNthFromEnd().removeNthFromEnd(to_linked(values, RemoveNthNode), n)
    assert to_list(result) == expected


@pytest.mark.parametrize(
    "groups, expected",
    [
        ([], []),
        ([[]], []),
        ([[], []], []),
        ([[1, 2, 3]], [1, 2, 3]),
        ([[1, 4, 5], [1, 3, 4], [2, 6]], [1, 1, 2, 3, 4, 4, 5, 6]),
        ([[], [2, 5], [], [-1, 2]], [-1, 2, 2, 5]),
    ],
)
def test_merge_k_lists(groups: list[list[int]], expected: list[int]) -> None:
    heads = [to_linked(group, MergeKNode) for group in groups]
    result = MergeKLists().mergeKLists(heads)
    assert to_list(result) == expected


@pytest.mark.parametrize(
    "k, expected",
    [
        (1, [1, 2, 3]),
        (2, [2, 1, 4, 3, 5]),
        (3, [3, 2, 1, 4, 5]),
        (3, [3, 2, 1, 6, 5, 4]),
    ],
)
def test_reverse_k_group(k: int, expected: list[int]) -> None:
    nodes = [GroupNode(i) for i in range(1, len(expected) + 1)]
    for left, right in zip(nodes, nodes[1:]):
        left.next = right

    node = ReverseKGroup().reverseKGroup(nodes[0], k)
    for value in expected:
        assert node is not None
        assert node is nodes[value - 1]
        assert node.val == value
        node = node.next
    assert node is None


@pytest.mark.parametrize(
    "capacity, ops, expected",
    [
        (
            2,
            [
                ("put", 1, 10),
                ("put", 2, 20),
                ("get", 1),
                ("put", 3, 30),
                ("get", 2),
                ("put", 4, 40),
                ("get", 1),
                ("get", 3),
                ("get", 4),
            ],
            [None, None, 10, None, -1, None, -1, 30, 40],
        ),
        (
            2,
            [
                ("put", 1, 1),
                ("put", 2, 2),
                ("put", 1, 100),
                ("put", 3, 3),
                ("get", 1),
                ("get", 2),
                ("get", 3),
            ],
            [None, None, None, None, 100, -1, 3],
        ),
        (
            1,
            [
                ("get", 1),
                ("put", 1, 10),
                ("get", 1),
                ("put", 2, 20),
                ("get", 1),
                ("get", 2),
            ],
            [-1, None, 10, None, -1, 20],
        ),
    ],
)
def test_lru_cache(
    capacity: int, ops: list[tuple[str, ...]], expected: list[int | None]
) -> None:
    cache = LRUCache(capacity)
    actual: list[int | None] = []
    for op in ops:
        if op[0] == "get":
            actual.append(cache.get(int(op[1])))
        else:
            cache.put(int(op[1]), int(op[2]))
            actual.append(None)
    assert actual == expected
