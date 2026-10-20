from __future__ import annotations

import pytest

from app.security import UnsafeUrlError, validate_public_url


def test_rejects_localhost() -> None:
    with pytest.raises(UnsafeUrlError):
        validate_public_url("http://localhost/admin")


def test_rejects_private_ip() -> None:
    with pytest.raises(UnsafeUrlError):
        validate_public_url("http://127.0.0.1:8080/secret")


def test_rejects_embedded_credentials() -> None:
    with pytest.raises(UnsafeUrlError):
        validate_public_url("https://user:pass@example.com/article")


def test_rejects_non_http_scheme() -> None:
    with pytest.raises(UnsafeUrlError):
        validate_public_url("file:///etc/passwd")
