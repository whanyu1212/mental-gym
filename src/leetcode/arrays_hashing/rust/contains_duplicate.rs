/*Bring hashset into the scope, :: seperates parts of a path */
use std::collections::HashSet;

pub struct Solution;

/*
impl Solution {
    pub fn has_duplicate(nums: Vec<i32>) -> bool {
        for i in 0..nums.len() {
            for j in (i + 1)..nums.len() {
                if nums[i] == nums[j] {
                    return true;
                }
            }
        }
        false
    }
}
*/

impl Solution {
    pub fn has_duplicate(nums: Vec<i32>) -> bool {
        let mut seen = HashSet::new();
        // nums.into_iter().any(|num| !seen.insert(num))
        for num in nums {
            let was_new = seen.insert(num);
            if !was_new {
                return true;
            }
        }
        false
    }
}

#[cfg(test)]
mod tests {
    use super::Solution;

    #[test]
    fn checks_for_duplicates() {
        let cases = [
            ("non-adjacent duplicate", vec![1, 2, 3, 2], true),
            ("all distinct", vec![1, 2, 3], false),
            ("single element", vec![7], false),
            ("empty input", vec![], false),
        ];

        for (case, nums, expected) in cases {
            assert_eq!(Solution::has_duplicate(nums), expected, "{case}");
        }
    }
}
