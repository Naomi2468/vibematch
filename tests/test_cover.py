from backend import cover
from fastapi import HTTPException
from unittest.mock import patch
import pytest, io, json, base64
from urllib.error import HTTPError


def sample(style="Auto"):
    return cover.CoverRequest(style=style, title="Quiet Hours", mood="little bored")


@pytest.mark.parametrize("style", cover.STYLES)
def test_styles(monkeypatch, style):
    def mock(req, timeout):
        data = json.loads(req.data)
        assert cover.STYLES[style] in data["contents"][0]["parts"][0]["text"]
        assert data["generationConfig"]["imageConfig"]["aspectRatio"] == "1:1"
        assert timeout == 90
        part = {
            "inlineData": {
                "mimeType": "image/png",
                "data": base64.b64encode(b"sample").decode(),
            }
        }
        return io.BytesIO(
            json.dumps(
                {"candidates": [{"content": {"parts": [{"text": "ignored"}, part]}}]}
            ).encode()
        )

    monkeypatch.setattr(cover, "urlopen", mock)
    monkeypatch.setattr(cover, "get_key", lambda: "fake")
    result = cover.create_cover(sample(style))
    assert result.body == b"sample" and result.media_type == "image/png"


def test_failure():
    with (
        patch.object(cover, "get_key", return_value=None),
        pytest.raises(HTTPException) as e,
    ):
        cover.create_cover(sample())
    assert e.value.status_code == 503
    with (
        patch.object(
            cover, "urlopen", side_effect=HTTPError("", 429, "private", {}, None)
        ),
        pytest.raises(HTTPException) as e,
    ):
        cover.render(sample(), "fake")
    assert e.value.status_code == 429 and "private" not in e.value.detail
    with (
        patch.object(cover, "urlopen", return_value=io.BytesIO(b"{}")),
        pytest.raises(HTTPException) as e,
    ):
        cover.render(sample(), "fake")
    assert e.value.status_code == 422
