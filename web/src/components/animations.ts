import AddTwoNumbersAnimation from "./AddTwoNumbersAnimation.astro";
import BinarySearchAnimation from "./BinarySearchAnimation.astro";
import BoatsToSavePeopleAnimation from "./BoatsToSavePeopleAnimation.astro";
import BuySellStockAnimation from "./BuySellStockAnimation.astro";
import CharacterReplacementAnimation from "./CharacterReplacementAnimation.astro";
import ConcatenationOfArrayAnimation from "./ConcatenationOfArrayAnimation.astro";
import ContainerWithMostWaterAnimation from "./ContainerWithMostWaterAnimation.astro";
import ContainsDuplicate2Animation from "./ContainsDuplicate2Animation.astro";
import ContainsDuplicateAnimation from "./ContainsDuplicateAnimation.astro";
import DesignHashMapAnimation from "./DesignHashMapAnimation.astro";
import DesignHashSetAnimation from "./DesignHashSetAnimation.astro";
import EncodeDecodeStringsAnimation from "./EncodeDecodeStringsAnimation.astro";
import FindMinRotatedAnimation from "./FindMinRotatedAnimation.astro";
import FourSumAnimation from "./FourSumAnimation.astro";
import GenerateParenthesesAnimation from "./GenerateParenthesesAnimation.astro";
import GroupAnagramsAnimation from "./GroupAnagramsAnimation.astro";
import KokoEatingBananasAnimation from "./KokoEatingBananasAnimation.astro";
import LongestCommonPrefixAnimation from "./LongestCommonPrefixAnimation.astro";
import LongestConsecutiveSequenceAnimation from "./LongestConsecutiveSequenceAnimation.astro";
import LongestSubstringAnimation from "./LongestSubstringAnimation.astro";
import LRUCacheAnimation from "./LRUCacheAnimation.astro";
import MajorityElementAnimation from "./MajorityElementAnimation.astro";
import MajorityElementIIAnimation from "./MajorityElementIIAnimation.astro";
import MaximumSubarrayAnimation from "./MaximumSubarrayAnimation.astro";
import MaximumSumCircularSubarrayAnimation from "./MaximumSumCircularSubarrayAnimation.astro";
import MergeKSortedListsAnimation from "./MergeKSortedListsAnimation.astro";
import MergeSortedArrayAnimation from "./MergeSortedArrayAnimation.astro";
import MergeStringsAlternatelyAnimation from "./MergeStringsAlternatelyAnimation.astro";
import MergeTwoSortedListsAnimation from "./MergeTwoSortedListsAnimation.astro";
import MinimumWindowSubstringAnimation from "./MinimumWindowSubstringAnimation.astro";
import MinStackAnimation from "./MinStackAnimation.astro";
import PermutationInStringAnimation from "./PermutationInStringAnimation.astro";
import ProductExceptSelfAnimation from "./ProductExceptSelfAnimation.astro";
import RangeSumQuery2DImmutableAnimation from "./RangeSumQuery2DImmutableAnimation.astro";
import RangeSumQueryImmutableAnimation from "./RangeSumQueryImmutableAnimation.astro";
import RemoveDuplicatesAnimation from "./RemoveDuplicatesAnimation.astro";
import RemoveDuplicatesIIAnimation from "./RemoveDuplicatesIIAnimation.astro";
import RemoveNthFromEndAnimation from "./RemoveNthFromEndAnimation.astro";
import ReverseLinkedListAnimation from "./ReverseLinkedListAnimation.astro";
import ReverseStringAnimation from "./ReverseStringAnimation.astro";
import RPNAnimation from "./RPNAnimation.astro";
import Search2DMatrixAnimation from "./Search2DMatrixAnimation.astro";
import SearchRotatedArrayAnimation from "./SearchRotatedArrayAnimation.astro";
import SlidingWindowMaximumAnimation from "./SlidingWindowMaximumAnimation.astro";
import SortAnArrayAnimation from "./SortAnArrayAnimation.astro";
import SortColorsAnimation from "./SortColorsAnimation.astro";
import SubarrayAvgThresholdAnimation from "./SubarrayAvgThresholdAnimation.astro";
import ThreeSumAnimation from "./ThreeSumAnimation.astro";
import TopKFrequentElementsAnimation from "./TopKFrequentElementsAnimation.astro";
import TrappingRainWaterAnimation from "./TrappingRainWaterAnimation.astro";
import TwoSumAnimation from "./TwoSumAnimation.astro";
import TwoSumIIAnimation from "./TwoSumIIAnimation.astro";
import ValidAnagramAnimation from "./ValidAnagramAnimation.astro";
import ValidPalindrome2Animation from "./ValidPalindrome2Animation.astro";
import ValidPalindromeAnimation from "./ValidPalindromeAnimation.astro";
import ValidSudokuAnimation from "./ValidSudokuAnimation.astro";
import SubarraySumAnimation from "./notes/PrefixSumHashmapViz.astro";
import XorQueriesAnimation from "./notes/PrefixXorViz.astro";
import RotateArrayAnimation from "./RotateArrayAnimation.astro";

// Single source of truth for algorithm slug -> step-by-step animation component.
// Shared by problem pages (`/algorithms/[slug]`) and `<ProblemBrief>` in notes.
export const animationBySlug = {
	"1-two-sum": TwoSumAnimation,
	"75-sort-colors": SortColorsAnimation,
	"3-longest-substring-without-repeating-characters": LongestSubstringAnimation,
	"121-best-time-to-buy-and-sell-stock": BuySellStockAnimation,
	"150-evaluate-reverse-polish-notation": RPNAnimation,
	"36-valid-sudoku": ValidSudokuAnimation,
	"42-trapping-rain-water": TrappingRainWaterAnimation,
	"11-container-with-most-water": ContainerWithMostWaterAnimation,
	"125-valid-palindrome": ValidPalindromeAnimation,
	"680-valid-palindrome-ii": ValidPalindrome2Animation,
	"15-3sum": ThreeSumAnimation,
	"155-min-stack": MinStackAnimation,
	"167-two-sum-ii-input-array-is-sorted": TwoSumIIAnimation,
	"238-product-of-array-except-self": ProductExceptSelfAnimation,
	"424-longest-repeating-character-replacement": CharacterReplacementAnimation,
	"219-contains-duplicate-ii": ContainsDuplicate2Animation,
	"1343-number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold":
		SubarrayAvgThresholdAnimation,
	"567-permutation-in-string": PermutationInStringAnimation,
	"217-contains-duplicate": ContainsDuplicateAnimation,
	"242-valid-anagram": ValidAnagramAnimation,
	"1929-concatenation-of-array": ConcatenationOfArrayAnimation,
	"14-longest-common-prefix": LongestCommonPrefixAnimation,
	"169-majority-element": MajorityElementAnimation,
	"229-majority-element-ii": MajorityElementIIAnimation,
	"49-group-anagrams": GroupAnagramsAnimation,
	"128-longest-consecutive-sequence": LongestConsecutiveSequenceAnimation,
	"271-encode-and-decode-strings": EncodeDecodeStringsAnimation,
	"304-range-sum-query-2d-immutable": RangeSumQuery2DImmutableAnimation,
	"347-top-k-frequent-elements": TopKFrequentElementsAnimation,
	"239-sliding-window-maximum": SlidingWindowMaximumAnimation,
	"21-merge-two-sorted-lists": MergeTwoSortedListsAnimation,
	"705-design-hashset": DesignHashSetAnimation,
	"706-design-hashmap": DesignHashMapAnimation,
	"912-sort-an-array": SortAnArrayAnimation,
	"53-maximum-subarray": MaximumSubarrayAnimation,
	"918-maximum-sum-circular-subarray": MaximumSumCircularSubarrayAnimation,
	"560-subarray-sum-equals-k": SubarraySumAnimation,
	"1310-xor-queries-of-a-subarray": XorQueriesAnimation,
	"26-remove-duplicates-from-sorted-array": RemoveDuplicatesAnimation,
	"80-remove-duplicates-from-sorted-array-ii": RemoveDuplicatesIIAnimation,
	"88-merge-sorted-array": MergeSortedArrayAnimation,
	"344-reverse-string": ReverseStringAnimation,
	"1768-merge-strings-alternately": MergeStringsAlternatelyAnimation,
	"303-range-sum-query-immutable": RangeSumQueryImmutableAnimation,
	"704-binary-search": BinarySearchAnimation,
	"74-search-a-2d-matrix": Search2DMatrixAnimation,
	"153-find-minimum-in-rotated-sorted-array": FindMinRotatedAnimation,
	"33-search-in-rotated-sorted-array": SearchRotatedArrayAnimation,
	"875-koko-eating-bananas": KokoEatingBananasAnimation,
	"206-reverse-linked-list": ReverseLinkedListAnimation,
	"19-remove-nth-node-from-end-of-list": RemoveNthFromEndAnimation,
	"2-add-two-numbers": AddTwoNumbersAnimation,
	"23-merge-k-sorted-lists": MergeKSortedListsAnimation,
	"146-lru-cache": LRUCacheAnimation,
	"76-minimum-window-substring": MinimumWindowSubstringAnimation,
	"22-generate-parentheses": GenerateParenthesesAnimation,
	"18-4sum": FourSumAnimation,
	"189-rotate-array": RotateArrayAnimation,
	"881-boats-to-save-people": BoatsToSavePeopleAnimation,
} as const;

export type AnimatedProblemSlug = keyof typeof animationBySlug;

export function getAnimationForSlug(slug: string | undefined) {
	if (!slug) return undefined;
	return animationBySlug[slug as AnimatedProblemSlug];
}

export function extractAlgorithmSlug(localHref: string | undefined): string | undefined {
	if (!localHref) return undefined;
	const match = localHref.match(/(?:^|\/)algorithms\/([^/?#]+)/);
	return match?.[1];
}
