"""Unit and regression tests for
src/dsa_from_scratch/list_adt/python."""

import pytest
from list_adt.python.deque_array import ArrayDeque
from list_adt.python.deque_linked_list import LinkedListDequeue
from list_adt.python.design_linked_list import LinkedList as DesignLinkedList
from list_adt.python.doubly_linked_list import DoublyLinkedList
from list_adt.python.linked_list_patterns import (
    ListNode as PatternNode,
)
from list_adt.python.linked_list_patterns import (
    createLinkedList,
    findMiddle,
    hasCycle,
    reverseList,
)
from list_adt.python.queue_array import ArrayQueue
from list_adt.python.queue_linked_list import LinkedListQueue
from list_adt.python.singly_linked_list import SinglyLinkedList
from list_adt.python.stack import LinkedListStack as StackLinkedList
from list_adt.python.stack import ListStack
from list_adt.python.stack_array import ArrayStack
from list_adt.python.stack_linked_list import LinkedListStack

# --- SinglyLinkedList --------------------------------------------------------


def test_singly_linked_list_crud() -> None:
    ll = SinglyLinkedList()
    assert str(ll) == ""
    assert ll.find(1) == -1

    for value in (1, 2, 3, 4):
        ll.insert(value)
    assert str(ll) == "4 -> 3 -> 2 -> 1"

    ll.insert(5, 2)
    ll.insert(9, 5)  # append at index == length
    assert str(ll) == "4 -> 3 -> 5 -> 2 -> 1 -> 9"

    assert ll.access(0) == 4
    assert ll.access(2) == 5
    assert ll.access(5) == 9
    assert ll.find(5) == 2
    assert ll.find(99) == -1

    ll.remove(4)  # head
    ll.remove(5)  # middle
    ll.remove(9)  # tail
    ll.remove(99)  # missing
    assert str(ll) == "3 -> 2 -> 1"


@pytest.mark.parametrize("position", [-1, 1, 2])
def test_singly_insert_out_of_range_empty(position: int) -> None:
    with pytest.raises(IndexError):
        SinglyLinkedList().insert(10, position)


@pytest.mark.parametrize("position", [-1, 3, 5])
def test_singly_insert_out_of_range_non_empty(position: int) -> None:
    ll = SinglyLinkedList()
    ll.insert(1)
    ll.insert(2)
    with pytest.raises(IndexError):
        ll.insert(99, position)


@pytest.mark.parametrize("position", [-1, 0, 1])
def test_singly_access_out_of_range_empty(position: int) -> None:
    with pytest.raises(IndexError):
        SinglyLinkedList().access(position)


@pytest.mark.parametrize("position", [-1, 2, 5])
def test_singly_access_out_of_range_non_empty(position: int) -> None:
    ll = SinglyLinkedList()
    ll.insert(1)
    ll.insert(2)
    with pytest.raises(IndexError):
        ll.access(position)


# --- DoublyLinkedList --------------------------------------------------------


def _forward_and_backward(dll: DoublyLinkedList) -> tuple[list[int], list[int]]:
    forward = []
    node = dll.head
    while node:
        forward.append(node.data)
        node = node.next

    backward = []
    node = dll.tail
    while node:
        backward.append(node.data)
        node = node.prev
    return forward, list(reversed(backward))


def test_doubly_linked_list_crud_and_links() -> None:
    dll = DoublyLinkedList()
    assert dll.size() == 0
    assert str(dll) == ""

    for value in (1, 2, 3):
        dll.insert(value)  # 3 <-> 2 <-> 1
    dll.insert(4, 1)  # 3 <-> 4 <-> 2 <-> 1
    dll.insert(5, 4)  # append at index == size
    assert str(dll) == "3 <-> 4 <-> 2 <-> 1 <-> 5"
    assert _forward_and_backward(dll) == ([3, 4, 2, 1, 5], [3, 4, 2, 1, 5])

    for i, expected in enumerate([3, 4, 2, 1, 5]):
        assert dll.access(i) == expected
        assert dll.find(expected) == i
    assert dll.find(99) == -1

    dll.remove(3)  # head
    dll.remove(2)  # middle
    dll.remove(5)  # tail
    assert _forward_and_backward(dll) == ([4, 1], [4, 1])

    dll.remove(4)
    dll.remove(1)
    assert dll.head is None
    assert dll.tail is None
    assert dll.size() == 0


@pytest.mark.parametrize("position", [-1, 1, 5])
def test_doubly_insert_out_of_range_empty(position: int) -> None:
    with pytest.raises(IndexError):
        DoublyLinkedList().insert(10, position)


@pytest.mark.parametrize("position", [-1, 3, 10])
def test_doubly_insert_out_of_range_non_empty(position: int) -> None:
    dll = DoublyLinkedList()
    dll.insert(1)
    dll.insert(2)
    with pytest.raises(IndexError):
        dll.insert(99, position)


@pytest.mark.parametrize("position", [-1, 0, 1])
def test_doubly_access_out_of_range_empty(position: int) -> None:
    with pytest.raises(IndexError):
        DoublyLinkedList().access(position)


@pytest.mark.parametrize("position", [-1, 3, 10])
def test_doubly_access_out_of_range_non_empty(position: int) -> None:
    dll = DoublyLinkedList()
    for v in (1, 2, 3):
        dll.insert(v)
    with pytest.raises(IndexError):
        dll.access(position)


# --- ArrayQueue --------------------------------------------------------------


def test_array_queue_wraparound_and_bounds() -> None:
    q = ArrayQueue(3)
    assert q.capacity() == 3
    assert q.is_empty()
    assert q.to_list() == []

    q.push(1)
    q.push(2)
    q.push(3)
    assert q.size() == 3
    assert q.peek() == 1
    assert q.to_list() == [1, 2, 3]
    with pytest.raises(IndexError):
        q.push(4)

    assert q.pop() == 1
    assert q.pop() == 2
    q.push(4)
    q.push(5)  # wraps around
    assert q.to_list() == [3, 4, 5]
    assert [q.pop(), q.pop(), q.pop()] == [3, 4, 5]
    assert q.is_empty()

    with pytest.raises(IndexError):
        q.pop()
    with pytest.raises(IndexError):
        q.peek()


def test_array_queue_rejects_negative_capacity() -> None:
    with pytest.raises(ValueError):
        ArrayQueue(-1)


def test_array_queue_zero_capacity() -> None:
    q = ArrayQueue(0)
    assert q.is_empty()
    with pytest.raises(IndexError):
        q.push(1)


# --- LinkedListQueue ---------------------------------------------------------


def test_linked_list_queue_fifo_and_clears_rear() -> None:
    q = LinkedListQueue()
    assert q.is_empty()
    with pytest.raises(IndexError):
        q.dequeue()
    with pytest.raises(IndexError):
        q.peek()

    q.enqueue(10)
    q.enqueue(20)
    assert q.size() == 2
    assert q.peek() == 10
    assert q.to_list() == [10, 20]

    assert q.dequeue() == 10
    assert q.dequeue() == 20
    assert q.is_empty()
    assert q.front is None
    assert q.rear is None

    # Still usable after draining completely.
    q.enqueue(30)
    assert q.to_list() == [30]
    assert q.front is q.rear


# --- ArrayDeque --------------------------------------------------------------


def test_array_deque_wraparound_and_bounds() -> None:
    d = ArrayDeque(3)
    assert d.is_empty()
    assert not d.is_full()

    d.push_first(2)
    d.push_last(3)
    d.push_first(1)
    assert d.is_full()
    assert d.to_array() == [1, 2, 3]
    assert d.peek_first() == 1
    assert d.peek_last() == 3

    with pytest.raises(IndexError):
        d.push_first(0)
    with pytest.raises(IndexError):
        d.push_last(4)

    assert d.pop_last() == 3
    assert d.pop_first() == 1
    assert d.pop_first() == 2
    assert d.is_empty()

    for op in (d.pop_first, d.pop_last, d.peek_first, d.peek_last):
        with pytest.raises(IndexError):
            op()


def test_array_deque_rejects_negative_capacity() -> None:
    with pytest.raises(ValueError):
        ArrayDeque(-1)


# --- LinkedListDequeue -------------------------------------------------------


def test_linked_list_deque_ends_and_to_array() -> None:
    d = LinkedListDequeue()
    assert d.is_empty()
    assert d.to_array() == []

    d.push_first(2)
    d.push_last(3)
    d.push_first(1)
    assert d.size() == 3
    assert d.to_array() == [1, 2, 3]
    assert d.peek_first() == 1
    assert d.peek_last() == 3

    assert d.pop_last() == 3
    assert d.pop_first() == 1
    assert d.pop_last() == 2
    assert d.is_empty()
    assert d.front is None
    assert d.rear is None
    assert d.to_array() == []

    for op in (d.pop_first, d.pop_last, d.peek_first, d.peek_last):
        with pytest.raises(IndexError):
            op()


# --- Linked list patterns ----------------------------------------------------


def _to_values(head: PatternNode | None) -> list[int]:
    values = []
    while head:
        values.append(head.val)
        head = head.next
    return values


def test_linked_list_patterns_empty_single_and_multi() -> None:
    assert createLinkedList([]) is None
    assert reverseList(None) is None
    assert findMiddle(None) is None
    assert not hasCycle(None)

    single = createLinkedList([7])
    assert _to_values(reverseList(single)) == [7]
    assert findMiddle(createLinkedList([7])).val == 7
    assert not hasCycle(createLinkedList([7]))

    head = createLinkedList([1, 2, 3, 4, 5])
    assert findMiddle(head).val == 3
    assert _to_values(reverseList(head)) == [5, 4, 3, 2, 1]
    assert findMiddle(createLinkedList([1, 2, 3, 4])).val == 3


def test_has_cycle_uses_node_identity() -> None:
    class ValueEqNode(PatternNode):
        def __eq__(self, other: object) -> bool:
            return isinstance(other, ValueEqNode) and self.val == other.val

    # Acyclic list with duplicate values must not trigger a false cycle.
    a = ValueEqNode(1, ValueEqNode(1, ValueEqNode(1)))
    assert not hasCycle(a)

    # Actual cycle must be detected.
    n1 = ValueEqNode(1)
    n2 = ValueEqNode(2)
    n1.next = n2
    n2.next = n1
    assert hasCycle(n1)


# --- DesignLinkedList (dummy head + tail) ------------------------------------


def test_design_linked_list_operations_and_tail_invariants() -> None:
    ll = DesignLinkedList()
    assert ll.getValues() == []
    assert ll.get(0) == -1
    assert ll.get(-1) == -1
    assert not ll.remove(0)
    assert not ll.remove(-1)

    ll.insertHead(1)
    assert ll.getValues() == [1]
    assert ll.tail is ll.head.next

    ll.insertTail(2)
    ll.insertHead(0)
    assert ll.getValues() == [0, 1, 2]
    assert [ll.get(0), ll.get(1), ll.get(2)] == [0, 1, 2]
    assert ll.get(3) == -1
    assert ll.get(-1) == -1

    # Out-of-bounds and negative remove leave the list untouched.
    assert not ll.remove(-1)
    assert not ll.remove(3)
    assert not ll.remove(10)
    assert ll.getValues() == [0, 1, 2]

    # Remove middle, head, and sole remaining (tail) node.
    assert ll.remove(1)
    assert ll.getValues() == [0, 2]
    assert ll.remove(0)
    assert ll.getValues() == [2]
    assert ll.remove(0)
    assert ll.getValues() == []
    assert ll.tail is ll.head

    # Subsequent insertTail must still work after emptying via remove(0).
    ll.insertTail(99)
    assert ll.getValues() == [99]
    assert ll.get(0) == 99


# --- Stacks ------------------------------------------------------------------


@pytest.mark.parametrize(
    "stack_cls", [ListStack, StackLinkedList, ArrayStack, LinkedListStack]
)
def test_stack_implementations_lifo(stack_cls) -> None:
    s = stack_cls()
    assert s.is_empty()
    with pytest.raises(IndexError):
        s.pop()
    with pytest.raises(IndexError):
        s.peek()

    s.push(1)
    s.push(2)
    s.push(3)
    assert not s.is_empty()
    assert s.peek() == 3
    assert [s.pop(), s.pop(), s.pop()] == [3, 2, 1]
    assert s.is_empty()
