"""FarmConnect API: OTP sign-in and per-account SQLite state persistence."""

from __future__ import annotations

import hashlib
import hmac
import base64
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT.parent / ".env")
DB_PATH = Path(os.getenv("DATABASE_PATH", str(ROOT / "farmconnect.db")))
if not DB_PATH.is_absolute():
    DB_PATH = ROOT.parent / DB_PATH
SECRET_KEY = os.getenv("SECRET_KEY", "")
OTP_DEV_MODE = os.getenv("OTP_DEV_MODE", "true").lower() == "true"
DEV_OTP = os.getenv("DEV_OTP", "4829")
TOKEN_TTL_SECONDS = int(os.getenv("TOKEN_TTL_SECONDS", "604800"))
FRONTEND_ORIGINS = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").split(",")
    if origin.strip()
]

if len(SECRET_KEY) < 32 or SECRET_KEY == "replace-with-a-long-random-secret":
    raise RuntimeError("Set SECRET_KEY to at least 32 random characters in .env before starting the API.")


@contextmanager
def database():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    with database() as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                phone TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL CHECK(role IN ('farmer', 'buyer', 'admin')),
                full_name TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS otp_codes (
                phone TEXT PRIMARY KEY,
                code_hash TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS app_states (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                state_json TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );
            """
        )


app = FastAPI(title="FarmConnect API", version="1.0.0", description="Persistent API for the FarmConnect React app")
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


class OtpRequest(BaseModel):
    phone: str = Field(min_length=10, max_length=16)


class VerifyRequest(BaseModel):
    phone: str = Field(min_length=10, max_length=16)
    otp: str = Field(pattern=r"^\d{4,8}$")
    role: str = Field(pattern=r"^(farmer|buyer|admin)$")
    full_name: str = Field(default="", max_length=120)
    org_location: str = Field(default="", max_length=180)


def normalize_phone(value: str) -> str:
    digits = re.sub(r"\D", "", value)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise HTTPException(status_code=422, detail="Enter a valid 10-digit mobile number")
    return digits


def make_token(user_id: str, role: str) -> str:
    payload = {"sub": user_id, "role": role, "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    encoded = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).rstrip(b"=")
    signature = hmac.new(SECRET_KEY.encode(), encoded, hashlib.sha256).digest()
    return encoded.decode() + "." + base64.urlsafe_b64encode(signature).rstrip(b"=").decode()


def require_user(authorization: str | None = Header(default=None)) -> dict[str, str]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Sign in to access FarmConnect data")
    try:
        payload_part, signature_part = authorization[7:].split(".", 1)
        payload_bytes = payload_part.encode()
        expected = hmac.new(SECRET_KEY.encode(), payload_bytes, hashlib.sha256).digest()
        padded = signature_part + "=" * (-len(signature_part) % 4)
        supplied = base64.urlsafe_b64decode(padded)
        if not hmac.compare_digest(expected, supplied):
            raise ValueError("invalid signature")
        payload_padded = payload_part + "=" * (-len(payload_part) % 4)
        payload = json.loads(base64.urlsafe_b64decode(payload_padded))
        if int(payload["exp"]) < int(time.time()):
            raise ValueError("expired token")
        with database() as db:
            user = db.execute("SELECT id, phone, role, full_name FROM users WHERE id = ?", (payload["sub"],)).fetchone()
        if not user:
            raise ValueError("unknown user")
        return dict(user)
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        raise HTTPException(status_code=401, detail="Session is invalid or expired") from None


@app.on_event("startup")
def startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "FarmConnect API"}


@app.post("/api/auth/request-otp")
def request_otp(body: OtpRequest) -> dict[str, Any]:
    phone = normalize_phone(body.phone)
    if not OTP_DEV_MODE:
        raise HTTPException(status_code=503, detail="OTP delivery is not configured. Set up an SMS provider to enable production sign-in.")
    code = DEV_OTP
    code_hash = hashlib.sha256(f"{phone}:{code}:{SECRET_KEY}".encode()).hexdigest()
    with database() as db:
        db.execute(
            "INSERT INTO otp_codes(phone, code_hash, expires_at, attempts) VALUES(?, ?, ?, 0) "
            "ON CONFLICT(phone) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0",
            (phone, code_hash, int(time.time()) + 600),
        )
    response: dict[str, Any] = {"message": "Demo OTP created. It expires in 10 minutes."}
    if OTP_DEV_MODE:
        response["devOtp"] = code
    return response


@app.post("/api/auth/verify-otp")
def verify_otp(body: VerifyRequest) -> dict[str, Any]:
    phone = normalize_phone(body.phone)
    code_hash = hashlib.sha256(f"{phone}:{body.otp}:{SECRET_KEY}".encode()).hexdigest()
    otp_error: tuple[int, str] | None = None
    user_id = ""
    full_name = ""
    role = body.role
    with database() as db:
        row = db.execute("SELECT code_hash, expires_at, attempts FROM otp_codes WHERE phone = ?", (phone,)).fetchone()
        if OTP_DEV_MODE and body.otp == DEV_OTP and not row:
            row = {"code_hash": code_hash, "expires_at": int(time.time()) + 600, "attempts": 0}
        if not row or int(row["expires_at"]) < int(time.time()):
            otp_error = (400, "OTP expired. Request a new code.")
        elif int(row["attempts"]) >= 5:
            otp_error = (429, "Too many incorrect OTP attempts. Request a new code.")
        elif not hmac.compare_digest(str(row["code_hash"]), code_hash):
            db.execute("UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = ?", (phone,))
            otp_error = (400, "Incorrect OTP")
        else:
            user = db.execute("SELECT id, phone, role, full_name FROM users WHERE phone = ?", (phone,)).fetchone()
            if user:
                user_id = user["id"]
                full_name = body.full_name.strip() or user["full_name"]
                db.execute("UPDATE users SET role = ?, full_name = ? WHERE id = ?", (role, full_name, user_id))
            else:
                user_id = secrets.token_hex(16)
                full_name = body.full_name.strip()
                db.execute(
                    "INSERT INTO users(id, phone, role, full_name, created_at) VALUES(?, ?, ?, ?, ?)",
                    (user_id, phone, role, full_name, int(time.time())),
                )
            db.execute("DELETE FROM otp_codes WHERE phone = ?", (phone,))
    if otp_error:
        raise HTTPException(status_code=otp_error[0], detail=otp_error[1])
    return {
        "accessToken": make_token(user_id, role),
        "tokenType": "bearer",
        "user": {"id": user_id, "phone": f"+91 {phone[:5]} {phone[5:]}", "role": role, "fullName": full_name},
    }


@app.get("/api/auth/me")
def me(user: dict[str, str] = Depends(require_user)) -> dict[str, str]:
    return {"id": user["id"], "phone": f"+91 {user['phone'][:5]} {user['phone'][5:]}", "role": user["role"], "fullName": user["full_name"]}


@app.get("/api/state")
def get_state(user: dict[str, str] = Depends(require_user)) -> dict[str, Any]:
    with database() as db:
        row = db.execute("SELECT state_json, updated_at FROM app_states WHERE user_id = ?", (user["id"],)).fetchone()
    if not row:
        return {"initialized": False, "state": None}
    return {"initialized": True, "state": json.loads(row["state_json"]), "updatedAt": row["updated_at"]}


@app.put("/api/state")
def put_state(state: dict[str, Any], user: dict[str, str] = Depends(require_user)) -> dict[str, Any]:
    required = {"language", "currentRole", "listings", "buyerRequests", "orders", "profile", "transactions"}
    missing = required.difference(state)
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing state fields: {', '.join(sorted(missing))}")
    if not all(isinstance(state[key], list) for key in ("listings", "buyerRequests", "orders", "transactions")):
        raise HTTPException(status_code=422, detail="Listings, requests, orders, and transactions must be arrays")
    if not isinstance(state["profile"], dict):
        raise HTTPException(status_code=422, detail="Profile must be an object")
    serialized = json.dumps(state, ensure_ascii=False, separators=(",", ":"))
    now = int(time.time())
    with database() as db:
        db.execute(
            "INSERT INTO app_states(user_id, state_json, updated_at) VALUES(?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET state_json=excluded.state_json, updated_at=excluded.updated_at",
            (user["id"], serialized, now),
        )
    return {"initialized": True, "updatedAt": now}
