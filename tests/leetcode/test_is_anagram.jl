using Test
include("../../src/leetcode/arrays_hashing/julia/is_anagram.jl")

@testset "isAnagram" begin
    @test isAnagram("anagram", "nagaram") == true
    @test isAnagram("rat", "car") == false
    @test isAnagram("a", "ab") == false
    @test isAnagram("ab", "a") == false
    @test isAnagram("a", "a") == true
    @test isAnagram("a", "b") == false
end
