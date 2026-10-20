from __future__ import annotations

from app.text_utils import canonicalize_url, clean_text, parse_datetime


def test_canonicalize_removes_tracking_and_fragment() -> None:
    assert (
        canonicalize_url(
            "HTTPS://Example.com:443/story/?utm_source=x&id=7&fbclid=y#comments"
        )
        == "https://example.com:443/story?id=7"
    )


def test_clean_text_collapses_whitespace_and_truncates() -> None:
    value = clean_text("Hello\n\n   world\tfrom   TrendScope", max_length=12)
    assert value == "Hello world…"


def test_parse_iso_and_rfc_dates() -> None:
    iso = parse_datetime("2026-10-19T12:30:00Z")
    assert iso is not None and iso.year == 2026 and iso.hour == 12

    rfc = parse_datetime("Mon, 19 Oct 2026 08:00:00 GMT")
    assert rfc is not None and rfc.year == 2026 and rfc.hour == 8

    assert parse_datetime("not a date") is None
