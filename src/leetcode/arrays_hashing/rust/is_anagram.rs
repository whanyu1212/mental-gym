pub struct Solution;

impl Solution {
    // Sort bytes for ASCII text, where each character is one byte.
    // String parameters take ownership of both inputs. The return type is bool.
    pub fn is_anagram(s: String, t: String) -> bool {
        // String::len counts bytes. Return early if the byte lengths differ.
        if s.len() != t.len() {
            return false;
        }

        // into_bytes consumes each string and gives us a Vec<u8> of its UTF-8 bytes.
        // The type annotations are optional. The mut bindings let us sort in place.
        let mut s_sort: Vec<u8> = s.into_bytes();
        let mut t_sort: Vec<u8> = t.into_bytes();

        // The order of equal bytes does not matter for this comparison.
        s_sort.sort_unstable();
        t_sort.sort_unstable();

        // Without a trailing semicolon, the final expression returns its bool.
        s_sort == t_sort
    }

    // &str parameters borrow text. This version compares Unicode scalar values.
    pub fn is_anagram_chars(s: &str, t: &str) -> bool {
        fn sorted_chars(text: &str) -> Vec<char> {
            // chars() yields values one at a time. collect() builds the vector.
            let mut chars: Vec<char> = text.chars().collect();
            chars.sort_unstable();
            chars
        }

        sorted_chars(s) == sorted_chars(t)
    }
}

#[cfg(test)]
mod tests {
    use super::Solution;

    #[test]
    fn compares_ascii_anagrams() {
        for (s, t, expected) in [
            ("eat", "tea", true),
            ("aab", "aba", true),
            ("aab", "abb", false),
            ("ab", "a", false),
            ("", "", true),
        ] {
            assert_eq!(
                Solution::is_anagram(s.to_owned(), t.to_owned()),
                expected,
                "byte sort for {s:?} and {t:?}"
            );
            assert_eq!(
                Solution::is_anagram_chars(s, t),
                expected,
                "character sort for {s:?} and {t:?}"
            );
        }
    }

    #[test]
    fn compares_unicode_characters() {
        assert!(Solution::is_anagram_chars("aé", "éa"));

        // These strings have the same UTF-8 bytes in a different order.
        assert!(!Solution::is_anagram_chars("¢é", "©â"));
    }
}
