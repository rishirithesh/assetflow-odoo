from app.auth.security import create_password_reset_token, create_refresh_token, decode_token
from app.core.config import settings


def test_refresh_and_password_reset_tokens_round_trip():
    refresh_token = create_refresh_token("user@example.com", "Employee", 7)
    refresh_payload = decode_token(refresh_token)
    assert refresh_payload["sub"] == "user@example.com"
    assert refresh_payload["type"] == "refresh"

    reset_token = create_password_reset_token("user@example.com", 7)
    reset_payload = decode_token(reset_token)
    assert reset_payload["sub"] == "user@example.com"
    assert reset_payload["type"] == "password_reset"
