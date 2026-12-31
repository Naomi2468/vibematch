from backend.recommender import recommend

def test_local_swap_pool_and_mixed_language():
    result = recommend("雨天学习 nostalgic", 36)
    assert set(result["signals"]) == {"rain","focused","nostalgic"}
    assert len(result["recommendations"]) == 6
    assert len({t["id"] for t in result["recommendations"] + result["alternatives"]}) == 36


def test_ranked_and_diverse():
    result = recommend("nostalgic night drive", 4)
    assert len(result["recommendations"]) == 4
    assert all(0 <= x["match"] <= 100 for x in result["recommendations"])
    assert len({x["genre"] for x in result["recommendations"]}) >= 2


def test_expanded_library():
    from backend.data import TRACKS
    from backend.recommender import DIMS
    assert len(TRACKS) == len({t["id"] for t in TRACKS}) == 120
    assert all(0 <= t[d] <= 1 for t in TRACKS for d in DIMS)
    assert {"night","rain","nostalgic"} <= set(recommend("雨夜想家")["signals"])
