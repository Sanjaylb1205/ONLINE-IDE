import os
import jwt
import uuid
import json
import redis
import ipaddress
from flask import Flask, abort, request, jsonify, render_template, redirect, url_for, g
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
import logging
import uuid as _uuid
from urllib.parse import quote
from utils import (
    token_required,
    is_human,
    get_redis_connection,
    valid_languages,
    LANGUAGE_CANONICAL_MAP,
    SECRET_KEY,
    TEMP_FILE_URL,
    FILE_ID_RE,
)

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)-8s %(module)s - %(message)s",
)

app = Flask(__name__)

app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

app.config["MAX_CONTENT_LENGTH"] = 600 * 1024

CORS(
    app,
    origins=os.getenv("ALLOWED_ORIGINS", "*"),
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Recaptcha-Token",
        "X-Request-ID",
        "X-File-ID",
    ],
)

redis_host = os.getenv("REDIS_HOST")
redis_port = os.getenv("REDIS_PORT", "6379")
redis_password = os.getenv("REDIS_PASSWORD")
if redis_host and redis_password:
    encoded_password = quote(redis_password, safe="")
    REDIS_URL = f"rediss://default:{encoded_password}@{redis_host}:{redis_port}/0"
else:
    REDIS_URL = None

if not REDIS_URL:
    logging.warning("Redis not configured - rate limiting will use memory://")

app.config["RATELIMIT_STORAGE_URI"] = REDIS_URL or "memory://"

app.config["RATELIMIT_KEY_PREFIX"] = "onlineIdeTempFile"

app.config["RATELIMIT_STORAGE_OPTIONS"] = {
    "socket_connect_timeout": 5,
    "socket_timeout": 5,
    "health_check_interval": 15,
    "retry_on_timeout": True,
}

# In-memory storage fallback when Redis is not configured or reachable
_memory_store = {}

import sqlite3

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shared_files.db")


def init_db():
    try:
        conn = sqlite3.connect(DB_PATH, timeout=20)
        try:
            cursor = conn.cursor()
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS shared_files (
                    share_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    code TEXT NOT NULL,
                    language TEXT NOT NULL,
                    expiry_time TEXT NOT NULL,
                    expires_at REAL NOT NULL,
                    created_at REAL NOT NULL
                )
                """
            )
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_expires_at ON shared_files(expires_at)")
            cursor.execute("PRAGMA journal_mode = WAL")
            cursor.execute("PRAGMA synchronous = NORMAL")
            conn.commit()
        finally:
            conn.close()
    except Exception as e:
        logging.error(f"Failed to initialize SQLite DB: {e}")


init_db()


def save_shared_file(share_id, title, code, language, expiry_time_str, expires_at):
    try:
        conn = sqlite3.connect(DB_PATH, timeout=20)
        try:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT OR REPLACE INTO shared_files (share_id, title, code, language, expiry_time, expires_at, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (share_id, title, code, language, expiry_time_str, expires_at, datetime.now(timezone.utc).timestamp()),
            )
            conn.commit()
        finally:
            conn.close()
    except Exception as e:
        logging.error(f"SQLite save failed: {e}")


def get_shared_file(share_id):
    try:
        now = datetime.now(timezone.utc).timestamp()
        conn = sqlite3.connect(DB_PATH, timeout=20)
        try:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT title, code, language, expiry_time, expires_at FROM shared_files WHERE share_id = ?",
                (share_id,),
            )
            row = cursor.fetchone()
            # Fallback matching by UUID suffix if not found by exact share_id
            if not row and len(share_id) >= 36:
                uuid_part = share_id[-36:]
                cursor.execute(
                    "SELECT title, code, language, expiry_time, expires_at FROM shared_files WHERE share_id LIKE ?",
                    (f"%{uuid_part}",),
                )
                row = cursor.fetchone()
            if not row:
                return None, False
            title, code, language, formatted_expiry_time, expires_at = row
            if expires_at <= now:
                cursor.execute("DELETE FROM shared_files WHERE share_id = ?", (share_id,))
                if len(share_id) >= 36:
                    cursor.execute("DELETE FROM shared_files WHERE share_id LIKE ?", (f"%{share_id[-36:]}",))
                conn.commit()
                return None, True
            return {
                "title": title,
                "code": code,
                "language": language,
                "expiry_time": formatted_expiry_time,
            }, False
        finally:
            conn.close()
    except Exception as e:
        logging.error(f"SQLite get failed: {e}")
        return None, False


def delete_shared_file_db(share_id):
    try:
        conn = sqlite3.connect(DB_PATH, timeout=20)
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM shared_files WHERE share_id = ?", (share_id,))
            if len(share_id) >= 36:
                uuid_part = share_id[-36:]
                cursor.execute("DELETE FROM shared_files WHERE share_id LIKE ?", (f"%{uuid_part}",))
            conn.commit()
        finally:
            conn.close()
    except Exception as e:
        logging.error(f"SQLite delete failed: {e}")


def _rate_limit_key():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]

        try:
            decoded = jwt.decode(token, SECRET_KEY, algorithms=["HS512"])
            if decoded.get("sub"):
                g._cached_jwt = decoded
                return f"user:{decoded['sub']}"
        except Exception:
            pass

    xff = request.headers.get("X-Forwarded-For", "")
    ips = [ip.strip() for ip in xff.split(",") if ip.strip()]

    for ip in reversed(ips):
        try:
            addr = ipaddress.ip_address(ip)
            if not addr.is_private:
                return f"ip:{ip}"
        except ValueError:
            continue

    return f"ip:{get_remote_address()}"


limiter = Limiter(
    app=app,
    key_func=_rate_limit_key,
    default_limits=["200 per day", "50 per hour"],
    on_breach=lambda limit: logging.warning(f"Rate limit hit: {limit}"),
)


@app.before_request
def attach_request_id():
    g.request_id = request.headers.get("X-Request-ID", str(_uuid.uuid4()))


@app.after_request
def add_request_id_header(response):
    response.headers["X-Request-ID"] = g.get("request_id", "-")
    return response


@app.after_request
def add_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"

    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "frame-ancestors 'none'; "
        "object-src 'none'; "
        "base-uri 'self';"
    )

    response.headers["Strict-Transport-Security"] = "max-age=31536000"

    return response


@app.route("/", methods=["GET"])
def index():
    logging.info(f"[{g.request_id}] Serving index page.")
    return render_template("index.html")


@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "ok",
        "service": "tempfile"
    }), 200


@app.route("/temp-file-upload", methods=["POST"])
@limiter.limit("10 per minute")
@token_required
def upload_file():
    logging.info(f"[{g.request_id}] Received request to /temp-file-upload")
    token = request.headers.get("X-Recaptcha-Token")

    if not is_human(token):
        logging.warning(
            f"[{g.request_id}] reCAPTCHA verification failed for upload request."
        )
        abort(403, description="reCAPTCHA verification failed.")

    redis_client = get_redis_connection()

    try:
        ct = request.content_type or ""
        if "application/json" not in ct:
            return jsonify({"error": "Content-Type must be application/json"}), 415

        data = request.get_json(silent=True)
        if data is None:
            return jsonify({"error": "Request body must be valid JSON"}), 400

        if (
            not data.get("code")
            or not data.get("language")
            or not data.get("title")
            or not data.get("expiryTime")
        ):
            logging.warning(f"[{g.request_id}] Upload request missing required fields.")
            return (
                jsonify(
                    {"error": "Code, language, title, and expiry time are required"}
                ),
                400,
            )

        valid_expiry_times = (10, 30, 60, 1440, 10080)
        try:
            expiry_time_minutes = int(data["expiryTime"])
        except (TypeError, ValueError):
            return jsonify({"error": "expiryTime must be an integer (minutes)"}), 400

        if expiry_time_minutes not in valid_expiry_times:
            logging.warning(
                f"[{g.request_id}] Invalid expiry time received: {expiry_time_minutes}"
            )
            return (
                jsonify({"error": "Invalid expiry time. Please choose a valid value."}),
                400,
            )

        if not isinstance(data.get("title"), str):
            return jsonify({"error": "title must be a string"}), 400

        if not isinstance(data.get("language"), str):
            return jsonify({"error": "language must be a string"}), 400

        code = data["code"]
        raw_language = data["language"].strip().lower()
        title = data["title"][:200].strip()

        if not title:
            return jsonify({"error": "title cannot be blank or whitespace-only"}), 400

        language = LANGUAGE_CANONICAL_MAP.get(raw_language, raw_language)
        if language not in valid_languages:
            logging.warning(f"[{g.request_id}] Unsupported language: {raw_language}")
            return (
                jsonify({"error": "Unsupported language."}),
                400,
            )

        if len(code) > 512000:
            logging.warning(f"[{g.request_id}] Payload too large rejected.")
            return jsonify({"error": "Code exceeds maximum allowed size (500KB)."}), 413

        current_time = datetime.now(timezone.utc)
        expiry_time = current_time + timedelta(minutes=expiry_time_minutes)
        formatted_expiry_time = expiry_time.strftime("%Y-%m-%d %H:%M:%S UTC")

        file_id = str(uuid.uuid4())

        file_data = {
            "title": title,
            "code": code,
            "language": language,
            "expiry_time": formatted_expiry_time,
        }

        expires_at = current_time.timestamp() + (expiry_time_minutes * 60)
        stored_in_redis = False
        if redis_client:
            try:
                redis_client.set(
                    f"file:{language}-{file_id}:data",
                    json.dumps(file_data),
                    ex=expiry_time_minutes * 60,
                )
                stored_in_redis = True
            except Exception as e:
                logging.warning(f"Redis store failed, falling back to persistent DB: {e}")

        # Always save to persistent SQLite DB on the server
        save_shared_file(f"{language}-{file_id}", title, code, language, formatted_expiry_time, expires_at)

        # In-memory store
        _memory_store[f"file:{language}-{file_id}:data"] = {
            "data": file_data,
            "expires": expires_at
        }

        file_url = f"{TEMP_FILE_URL}/file/{language}-{file_id}"

        # Resolve frontend base URL from request origin/referer or FRONTEND_URL env var
        frontend_origin = request.headers.get("Origin") or ""
        if not frontend_origin:
            referer = request.headers.get("Referer") or ""
            if referer:
                from urllib.parse import urlparse
                parsed = urlparse(referer)
                if parsed.scheme and parsed.netloc:
                    frontend_origin = f"{parsed.scheme}://{parsed.netloc}"
        if not frontend_origin or "your-production-domain" in frontend_origin.lower():
            frontend_origin = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

        share_url = f"{frontend_origin}/share/{language}-{file_id}"

        logging.info(f"[{g.request_id}] Successfully created file {language}-{file_id}")

        return jsonify(
            {
                "message": "Code uploaded successfully",
                "fileUrl": file_url,
                "shareId": f"{language}-{file_id}",
                "shareUrl": share_url,
                "share_url": share_url,
                "expiry_time": formatted_expiry_time,
            }
        )

    except Exception as e:
        logging.error(f"[{g.request_id}] Unexpected error during file upload: {e}")
        return jsonify({"error": "An unexpected error occurred"}), 500


@app.route("/file/<path:shareId>", methods=["GET"])
@limiter.limit("300 per minute")
def get_file(shareId):
    safe_share_id = shareId[:100].strip()
    if safe_share_id.startswith("share/"):
        safe_share_id = safe_share_id[6:]
    safe_share_id = safe_share_id.strip("/")

    match = FILE_ID_RE.match(safe_share_id)
    if not match:
        logging.warning(f"[{g.request_id}] Invalid shareId format (sanitised): {safe_share_id}")
        return jsonify({"error": "Invalid file identifier", "message": "Invalid file identifier"}), 400

    shareId = safe_share_id
    logging.info(f"[{g.request_id}] Received request to get file: {shareId}")

    redis_client = get_redis_connection()

    try:
        header_shareId = request.headers.get("X-File-ID")

        if header_shareId:
            clean_header_id = header_shareId.strip()
            if clean_header_id.startswith("share/"):
                clean_header_id = clean_header_id[6:]
            if clean_header_id.lower() != shareId.lower():
                logging.warning(
                    f"[{g.request_id}] Redirecting mismatched file id: {header_shareId} vs {shareId}"
                )
                return redirect(url_for("index"))

        file_id = match.group(2)
        lang_prefix = match.group(1)
        language = lang_prefix[:-1].lower() if lang_prefix else None
        file_key = f"file:{shareId}:data"
        file_data = None
        is_expired = False

        if redis_client:
            try:
                raw_data = redis_client.get(file_key)
                if raw_data:
                    file_data = json.loads(raw_data)
                elif not lang_prefix:
                    keys = redis_client.keys(f"file:*-{file_id}:data")
                    if keys:
                        raw_data = redis_client.get(keys[0])
                        if raw_data:
                            file_data = json.loads(raw_data)
            except Exception as e:
                logging.warning(f"Redis get failed: {e}")

        # If not found in Redis, check persistent SQLite DB
        if not file_data:
            file_data, is_expired = get_shared_file(shareId)

        # If still not found and not marked expired, check in-memory store
        if not file_data and not is_expired:
            if file_key in _memory_store:
                entry = _memory_store[file_key]
                if entry["expires"] > datetime.now(timezone.utc).timestamp():
                    file_data = entry["data"]
                else:
                    _memory_store.pop(file_key, None)
                    is_expired = True
            elif not lang_prefix:
                for k, entry in list(_memory_store.items()):
                    if k.endswith(f"-{file_id}:data"):
                        if entry["expires"] > datetime.now(timezone.utc).timestamp():
                            file_data = entry["data"]
                        else:
                            _memory_store.pop(k, None)
                            is_expired = True
                        break

        if is_expired:
            logging.info(f"[{g.request_id}] Key expired: {file_key}")
            return jsonify({"error": "This share link has expired.", "message": "This share link has expired."}), 410

        if file_data is None:
            logging.info(f"[{g.request_id}] Key not found: {file_key}")
            return jsonify({"error": "Share link not found.", "message": "Share link not found."}), 404

        logging.info(f"[{g.request_id}] Successfully retrieved file: {file_key}")
        return jsonify(file_data), 200

    except Exception as e:
        logging.error(f"[{g.request_id}] Unexpected error during file retrieval: {e}")
        return jsonify({"error": "An unexpected error occurred"}), 500


@app.route("/file/<path:file_id>/delete", methods=["DELETE"])
@limiter.limit("10 per minute")
@token_required
def delete_file(file_id):
    logging.info(f"[{g.request_id}] Received request to delete file: {file_id}")
    token = request.headers.get("X-Recaptcha-Token")

    if not is_human(token):
        logging.warning(
            f"[{g.request_id}] reCAPTCHA verification failed for delete request."
        )
        abort(403, description="reCAPTCHA verification failed.")

    safe_id = file_id[:100].strip()
    if safe_id.startswith("share/"):
        safe_id = safe_id[6:]
    safe_id = safe_id.strip("/")

    match = FILE_ID_RE.match(safe_id)
    if not match:
        logging.warning(f"[{g.request_id}] Invalid file_id format (sanitised): {safe_id}")
        return jsonify({"error": "Invalid file identifier"}), 400

    file_key = f"file:{safe_id}:data"

    redis_client = get_redis_connection()
    if redis_client:
        try:
            redis_client.delete(file_key)
            if not match.group(1):
                keys = redis_client.keys(f"file:*-{match.group(2)}:data")
                for k in keys:
                    redis_client.delete(k)
        except Exception as e:
            logging.warning(f"Redis delete failed: {e}")

    # Delete from SQLite and memory store
    delete_shared_file_db(safe_id)
    _memory_store.pop(file_key, None)
    return jsonify({"message": "File deleted successfully"}), 200


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(debug=True, host="0.0.0.0", port=port)
