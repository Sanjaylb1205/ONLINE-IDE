import os
import re
import jwt
import redis
import requests
import logging
from functools import wraps
from flask import request, jsonify, g
from dotenv import load_dotenv
from urllib.parse import quote

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET")
RECAPTCHA_SECRET_KEY = os.getenv("RECAPTCHA_SECRET_KEY")
RECAPTCHA_THRESHOLD = float(os.getenv("RECAPTCHA_THRESHOLD", "0.5"))
RECAPTCHA_TIMEOUT = float(os.getenv("RECAPTCHA_TIMEOUT", "5"))
TEMP_FILE_URL = os.getenv("TEMP_FILE_URL")

_redis_client = None

valid_languages = {
    "c",
    "cpp",
    "java",
    "python",
    "javascript",
    "typescript",
    "html",
    "css",
    "go",
    "rust",
    "csharp",
    "php",
    "ruby",
    "swift",
    "kotlin",
    "dart",
    "scala",
    "r",
    "julia",
    "perl",
    "lua",
    "haskell",
    "elixir",
    "erlang",
    "fsharp",
    "objective-c",
    "vbnet",
    "bash",
    "powershell",
    "sql",
    "postgresql",
    "mysql",
    "mql",
    "assembly",
    "fortran",
    "cobol",
    "lisp",
    "prolog",
    "matlab",
    "groovy",
    "shell",
    "vhdl",
    "verilog",
    # Legacy/convenience aliases
    "mongodb",
    "htmlcssjs",
}

# Canonical alias mapping for all 43 languages
LANGUAGE_CANONICAL_MAP = {
    "c": "c",
    "c++": "cpp",
    "cpp": "cpp",
    "cplusplus": "cpp",
    "cxx": "cpp",
    "java": "java",
    "jdk": "java",
    "python": "python",
    "py": "python",
    "python3": "python",
    "javascript": "javascript",
    "js": "javascript",
    "node": "javascript",
    "nodejs": "javascript",
    "typescript": "typescript",
    "ts": "typescript",
    "html": "html",
    "css": "css",
    "go": "go",
    "golang": "go",
    "rust": "rust",
    "rs": "rust",
    "c#": "csharp",
    "csharp": "csharp",
    "cs": "csharp",
    "php": "php",
    "ruby": "ruby",
    "rb": "ruby",
    "swift": "swift",
    "kotlin": "kotlin",
    "kt": "kotlin",
    "dart": "dart",
    "scala": "scala",
    "r": "r",
    "julia": "julia",
    "jl": "julia",
    "perl": "perl",
    "pl": "perl",
    "lua": "lua",
    "haskell": "haskell",
    "hs": "haskell",
    "elixir": "elixir",
    "ex": "elixir",
    "exs": "elixir",
    "erlang": "erlang",
    "erl": "erlang",
    "f#": "fsharp",
    "fsharp": "fsharp",
    "fs": "fsharp",
    "objective-c": "objective-c",
    "objectivec": "objective-c",
    "objc": "objective-c",
    "vb.net": "vbnet",
    "vbnet": "vbnet",
    "vb": "vbnet",
    "bash": "bash",
    "sh": "bash",
    "powershell": "powershell",
    "ps1": "powershell",
    "sql": "sql",
    "postgresql": "postgresql",
    "postgres": "postgresql",
    "mysql": "mysql",
    "mongodb query language (mql)": "mql",
    "mongodb query language": "mql",
    "mql": "mql",
    "mongodb": "mql",
    "assembly": "assembly",
    "asm": "assembly",
    "fortran": "fortran",
    "f90": "fortran",
    "cobol": "cobol",
    "cbl": "cobol",
    "lisp": "lisp",
    "lsp": "lisp",
    "prolog": "prolog",
    "matlab": "matlab",
    "m": "matlab",
    "groovy": "groovy",
    "shell": "shell",
    "shell (bash)": "shell",
    "vhdl": "vhdl",
    "vhd": "vhdl",
    "verilog": "verilog",
    "v": "verilog",
    "htmlcssjs": "html",
}

_lang_pattern = "|".join(sorted(valid_languages, key=len, reverse=True))

# Matches either {lang}-{uuid} or bare {uuid}
FILE_ID_RE = re.compile(
    rf"^((?:{_lang_pattern})-)?([0-9a-fA-F]{{8}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{12}})$",
    re.IGNORECASE,
)


def get_redis_connection():
    global _redis_client
    if _redis_client is None:
        redis_host = os.getenv("REDIS_HOST")
        if not redis_host or not redis_host.strip():
            return None
        redis_port = os.getenv("REDIS_PORT", "6379")
        redis_password = os.getenv("REDIS_PASSWORD") or ""
        encoded_password = quote(redis_password, safe="")
        redis_url = f"rediss://default:{encoded_password}@{redis_host}:{redis_port}"
        try:
            client = redis.Redis.from_url(
                redis_url,
                socket_connect_timeout=3,
                socket_timeout=3,
                decode_responses=False,
            )
            client.ping()
            _redis_client = client
        except Exception as e:
            logging.error(f"Redis connection failed: {e}")
            _redis_client = None
            return None
    return _redis_client


def is_human(recaptcha_token):
    if RECAPTCHA_THRESHOLD <= 0.0 or os.getenv("SKIP_RECAPTCHA", "true").lower() in ("true", "1"):
        return True

    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return True

    if not recaptcha_token or not RECAPTCHA_SECRET_KEY:
        return False

    payload = {"secret": RECAPTCHA_SECRET_KEY, "response": recaptcha_token}

    try:
        response = requests.post(
            "https://www.google.com/recaptcha/api/siteverify",
            data=payload,
            timeout=RECAPTCHA_TIMEOUT,
        )
        response.raise_for_status()
        result = response.json()

        score = result.get("score", 0.0)
        if result.get("success") and score >= RECAPTCHA_THRESHOLD:
            return True
        else:
            return False

    except requests.exceptions.Timeout:
        return False
    except requests.exceptions.RequestException:
        return False


def token_required(f):
    @wraps(f)
    def decorator(*args, **kwargs):
        cached = g.get("_cached_jwt", None)
        if cached:
            request.user_data = cached
            return f(*args, **kwargs)

        token = None
        if "Authorization" in request.headers:
            auth_header = request.headers["Authorization"]
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]

        if not token:
            return jsonify({"message": "Token is missing!"}), 403
        try:
            decoded = jwt.decode(token, SECRET_KEY, algorithms=["HS512"])
            request.user_data = decoded
        except jwt.InvalidTokenError:
            return jsonify({"message": "Invalid token!"}), 401
        return f(*args, **kwargs)

    return decorator
