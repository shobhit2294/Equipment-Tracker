import hashlib
import hmac
import os
import secrets
import time

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer

SECRET = os.getenv("JWT_SECRET", "dev-only-secret-change-me-in-production")
DEFAULT_USER = os.getenv("ADMIN_USER", "admin").strip().lower()
DEFAULT_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")
_bearer = HTTPBearer()


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${derived.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, salt_hex, expected_hex = encoded.split("$", 2)
        if algorithm != "scrypt":
            return False
        actual = hashlib.scrypt(
            password.encode("utf-8"), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1, dklen=32
        )
        return hmac.compare_digest(actual, bytes.fromhex(expected_hex))
    except (ValueError, TypeError):
        return False


def create_token(username: str) -> str:
    return jwt.encode({"sub": username, "exp": int(time.time()) + 8 * 3600}, SECRET, "HS256")


def username_from_token(token: str) -> str | None:
    try:
        username = jwt.decode(token, SECRET, algorithms=["HS256"]).get("sub")
        return username if isinstance(username, str) and username else None
    except jwt.InvalidTokenError:
        return None


def valid(token: str) -> bool:
    return username_from_token(token) is not None


def require_user(cred=Depends(_bearer)) -> str:
    username = username_from_token(cred.credentials)
    if not username:
        raise HTTPException(401, "Session expired")
    return username
