"""Unit and regression tests for
src/dsa_from_scratch/stack_queue/python."""

import pytest
from stack_queue.python.deque_array import ArrayDeque
from stack_queue.python.deque_linked_list import LinkedListDequeue
from stack_queue.python.queue_array import ArrayQueue
from stack_queue.python.queue_linked_list import LinkedListQueue
from stack_queue.python.stack_array import ArrayStack
from stack_queue.python.stack_linked_list import LinkedListStack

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


# --- Stacks ------------------------------------------------------------------


@pytest.mark.parametrize("stack_cls", [ArrayStack, LinkedListStack])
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
