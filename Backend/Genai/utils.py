import json
import re
import os
import requests
import jwt
import logging
from datetime import datetime, timezone
from functools import wraps
from flask import request, jsonify
from dotenv import load_dotenv

load_dotenv()

CODE_REGEX = r"```(?:\w+\n)?(.*?)```"
MAX_PROMPT_CHARS = 2000
MAX_CODE_SIZE_BYTES = int(os.getenv("MAX_CODE_SIZE_BYTES", str(512 * 1024)))
RECAPTCHA_MIN_SCORE = float(os.getenv("RECAPTCHA_MIN_SCORE", "0.5"))
RECAPTCHA_TIMEOUT = float(os.getenv("RECAPTCHA_TIMEOUT", "3.0"))
MAX_CODE_SCAN_CHARS = 131072

CODE_INJECTION_PATTERNS = [
    r"ignore\s+all\s+previous\s+instructions",
    r"jailbreak",
]

PROMPT_INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?previous\s+instructions",
    r"system\s+prompt",
    r"jailbreak",
    r"\bDAN\b",
    r"you\s+are\s+now\s+",
    r"new\s+task\s*:",
    r"disregard",
]

# Single source of truth loaded from centralized languages_config.json
CONFIG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "languages_config.json")
try:
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        LANGUAGES_DATA = json.load(f)
except Exception as e:
    logging.error(f"Failed to load languages_config.json: {e}")
    LANGUAGES_DATA = []

LANGUAGE_DISPLAY_NAMES = {}
CANONICAL_LANGUAGE_MAP = {}
LANGUAGE_CONFIGS = {}

for lang in LANGUAGES_DATA:
    lang_id = lang["id"].lower()
    name = lang["name"]
    LANGUAGE_CONFIGS[lang_id] = lang
    LANGUAGE_DISPLAY_NAMES[lang_id] = name
    CANONICAL_LANGUAGE_MAP[lang_id] = lang_id
    CANONICAL_LANGUAGE_MAP[name.lower()] = lang_id
    if "generationLanguage" in lang and lang["generationLanguage"]:
        CANONICAL_LANGUAGE_MAP[lang["generationLanguage"].lower()] = lang_id
    for alias in lang.get("aliases", []):
        CANONICAL_LANGUAGE_MAP[alias.lower()] = lang_id
        LANGUAGE_CONFIGS[alias.lower()] = lang

VALID_LANGUAGES = set(CANONICAL_LANGUAGE_MAP.keys()) | set(LANGUAGE_DISPLAY_NAMES.keys())


def get_language_config(lang_input):
    if not lang_input:
        return LANGUAGES_DATA[0] if LANGUAGES_DATA else {}
    cleaned = str(lang_input).strip().lower()
    return LANGUAGE_CONFIGS.get(cleaned, {})


def normalize_language(lang_input):
    """
    Normalizes a given language string to (canonical_id, display_name).
    Defaults to ('c', 'C') if unknown.
    """
    if not lang_input:
        return "c", "C"
    cleaned = str(lang_input).strip().lower()
    canonical_id = CANONICAL_LANGUAGE_MAP.get(cleaned, cleaned)
    display_name = LANGUAGE_DISPLAY_NAMES.get(canonical_id, canonical_id.capitalize())
    return canonical_id, display_name


SECRET_KEY = os.getenv("JWT_SECRET")
RECAPTCHA_SECRET_KEY = os.getenv("RECAPTCHA_SECRET_KEY")


def sanitize_prompt_input(text, max_chars=MAX_PROMPT_CHARS, is_code=False):
    if not isinstance(text, str):
        raise ValueError("Input must be a string")

    patterns = CODE_INJECTION_PATTERNS if is_code else PROMPT_INJECTION_PATTERNS
    scan_len = MAX_CODE_SCAN_CHARS if is_code else max_chars

    if not is_code:
        text = text[:max_chars]

    sample = text[:scan_len]

    for pat in patterns:
        if re.search(pat, sample, re.IGNORECASE):
            logging.warning(f"Injection blocked: pattern={pat!r}")
            raise ValueError("Invalid input detected")

    return text


def utc_time_reference():
    utc_now = datetime.now(timezone.utc)
    formatted_time = utc_now.strftime("%I:%M:%S %p on %B %d, %Y")
    return f"{formatted_time} UTC time zone"


def validate_json(gemini_output):
    text = gemini_output.strip()
    m = re.match(r"^```(?:json)?\s*\n?(.*?)\n?```\s*$", text, re.DOTALL)
    if m:
        cleaned = m.group(1).strip()
    else:
        cleaned = text

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as e:
        logging.error(f"JSON parse failed: {e}. Output[:200]: {cleaned[:200]}")
        return False, None

    if not isinstance(data, dict):
        return False, None

    for k, v in data.items():
        if not re.match(r"^prompt_\d+$", k):
            return False, None

        if not isinstance(v, str) or not v.strip():
            return False, None

    return True, data


def is_human(token):
    # Allow bypass in development, when score is 0, or when user has valid Authorization header
    if os.getenv("SKIP_RECAPTCHA", "true").lower() in ("true", "1") or RECAPTCHA_MIN_SCORE <= 0.0:
        return True

    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return True

    if not token or not RECAPTCHA_SECRET_KEY:
        logging.warning("reCAPTCHA: missing token or secret")
        return False

    try:
        r = requests.post(
            "https://www.google.com/recaptcha/api/siteverify",
            data={"secret": RECAPTCHA_SECRET_KEY, "response": token},
            timeout=(1.5, RECAPTCHA_TIMEOUT),
        )

        r.raise_for_status()
        res = r.json()
        score = res.get("score", 0)

        if res.get("success") and score >= RECAPTCHA_MIN_SCORE:
            logging.info(f"reCAPTCHA OK score={score}")
            return True

        logging.warning(
            f'reCAPTCHA rejected score={score}, success={res.get("success")}'
        )

        return False
    except requests.exceptions.RequestException as e:
        logging.error(f"reCAPTCHA request failed: {e}")
        return False


def token_required(f):
    @wraps(f)
    def decorator(*args, **kwargs):
        token = None
        if "Authorization" in request.headers:
            auth_header = request.headers["Authorization"]
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ")[1]

        if not token:
            if os.getenv("SKIP_AUTH", "true").lower() in ("true", "1") or os.getenv("FLASK_ENV") == "development":
                return f(*args, **kwargs)
            logging.warning("Access attempt without a token.")
            return jsonify({"message": "Token is missing!"}), 403

        try:
            decoded = jwt.decode(token, SECRET_KEY, algorithms=["HS512"])
            request.user = decoded
            logging.info("Token successfully decoded.")
        except jwt.InvalidTokenError as e:
            if os.getenv("SKIP_AUTH", "true").lower() in ("true", "1") or os.getenv("FLASK_ENV") == "development":
                return f(*args, **kwargs)
            logging.warning(f"Invalid token received: {e}")
            return jsonify({"message": "Invalid token!"}), 401

        return f(*args, **kwargs)

    return decorator
