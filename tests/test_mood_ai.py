import io, json
import pytest
from backend import mood_ai as ai
from backend.main import mix, MoodRequest
from starlette.requests import Request


def run(text="little bored"):
    return mix(
        MoodRequest(q=text, use_ai=True),
        Request({"type": "http", "headers": [(b"content-type", b"application/json")]}),
    )


def test_missing(monkeypatch):
    monkeypatch.setattr(ai, "get_key", lambda: None)
    assert run()["signals"] == ["bored"]
    assert run("完全没想好")["playlistName"] == "Open Horizons"
    assert len(run()["recommendations"]) == 6


@pytest.mark.parametrize("bad", [None, "timeout", "genres", "valence"])
def test_response(monkeypatch, bad):
    monkeypatch.setattr(ai, "get_key", lambda: "fake")

    def mock(req, timeout):
        assert timeout == 12
        assert json.loads(req.data)["contents"][0]["parts"][0]["text"] == "little bored"
        assert b"fake" not in req.data
        if bad == "timeout":
            raise TimeoutError()
        out = dict(
            signal="bored",
            mood_label="Mild boredom",
            playlist_name="Off Script",
            cover_hue=0,
            genres=["jazz", "soul", "pop"],
            valence=0.41,
            energy=0.3,
            warmth=0.7,
            nostalgia=0.3,
            intensity=0.4,
        )
        if bad:
            out[bad] = 4
        return io.BytesIO(
            json.dumps(
                {
                    "candidates": [
                        {
                            "finishReason": "STOP",
                            "content": {"parts": [{"text": json.dumps(out)}]},
                        }
                    ]
                }
            ).encode()
        )

    monkeypatch.setattr(ai, "urlopen", mock)
    result = run()
    assert len(result["recommendations"]) == 6
    if bad:
        assert result["analysis"] == "unavailable"
    else:
        assert result["playlistName"] == "Off Script" and result["coverHue"] == 0
        assert result["mood"]["valence"] == 0.41
        assert result["genres"] == ["jazz", "soul", "pop"]
