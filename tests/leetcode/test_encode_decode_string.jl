using Test
include("../../src/leetcode/arrays_hashing/julia/encode_decode_string.jl")

@testset "EncodeDecodeString" begin
    @test encode(["abc", "def"]) == "3#abc3#def"
    @test decode("3#abc3#def") == ["abc", "def"]
end
