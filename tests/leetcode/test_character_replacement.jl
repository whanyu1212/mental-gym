using Test

include("../../src/leetcode/stack/julia/character_replacement.jl")

@testset "CharacterReplacement" begin
    @test characterReplacement("ABAB", 2) == 4
    @test characterReplacement("AABABBA", 1) == 4
end
