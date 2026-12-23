from backend.recommender import recommend


def test_ranked_and_diverse():
    result = recommend("nostalgic night drive", 4)
    assert len(result["recommendations"]) == 4
    assert all(0 <= x["match"] <= 100 for x in result["recommendations"])
    assert len({x["genre"] for x in result["recommendations"]}) >= 2
