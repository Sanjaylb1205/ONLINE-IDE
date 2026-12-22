import os
import re
import time
import uuid
import logging
import ipaddress
import threading
from urllib.parse import quote
from flask import (
    Flask,
    Response,
    abort,
    jsonify,
    render_template,
    request,
    stream_with_context,
    g,
)
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
from google import genai
from google.genai import types
from dotenv import load_dotenv

import requests

from prompts import (
    languages_prompts,
    generate_code_prompt,
    generate_instruction,
    compiler_instruction,
    refactor_code_prompt,
    refactor_code_prompt_user,
    refactor_instruction,
    improve_prompts,
    system_improve_prompt,
    html_prompt,
    css_prompt,
    js_prompt,
    html_generate_instruction,
    css_generate_instruction,
    js_generate_instruction,
    refactor_html_prompt,
    refactor_css_prompt,
    refactor_js_prompt,
    refactor_html_prompt_user,
    refactor_css_prompt_user,
    refactor_js_prompt_user,
    build_system_instruction,
    build_generation_contents,
    build_repair_system_instruction,
    build_repair_contents,
    get_improve_prompt_template,
)

from utils import (
    token_required,
    is_human,
    validate_json,
    utc_time_reference,
    VALID_LANGUAGES,
    CODE_REGEX,
    MAX_CODE_SIZE_BYTES,
    sanitize_prompt_input,
    SECRET_KEY,
    RECAPTCHA_SECRET_KEY,
    normalize_language,
    get_language_config,
    LANGUAGE_DISPLAY_NAMES,
)

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)-8s %(module)s - %(message)s",
)

app = Flask(__name__)

app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

MAX_DESCRIPTION_BYTES = int(os.getenv("MAX_DESCRIPTION_BYTES", "4096"))
STREAM_TIMEOUT_SECONDS = int(os.getenv("STREAM_TIMEOUT_SECONDS", "240"))
TIMEOUT_SENTINEL = "__REFACTOR_TIMEOUT__"
ERROR_SENTINEL = "__REFACTOR_ERROR__"

app.config["MAX_CONTENT_LENGTH"] = MAX_CODE_SIZE_BYTES + 4096

CORS(
    app,
    origins=os.getenv("ALLOWED_ORIGINS", "*"),
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Recaptcha-Token",
        "X-Request-ID",
    ],
)

REDIS_HOST = os.getenv("REDIS_HOST")
REDIS_PORT = os.getenv("REDIS_PORT", "6379")
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")

if REDIS_HOST and REDIS_PASSWORD:
    encoded_password = quote(REDIS_PASSWORD, safe="")
    REDIS_URL = f"rediss://default:{encoded_password}@{REDIS_HOST}:{REDIS_PORT}/0"
    logging.info(f"Redis configured: {REDIS_HOST}:{REDIS_PORT}")
else:
    REDIS_URL = None
    logging.warning(
        "Redis not configured - rate limiting will use memory:// (not suitable for production)"
    )

app.config["RATELIMIT_STORAGE_URI"] = REDIS_URL or "memory://"

app.config["RATELIMIT_KEY_PREFIX"] = "onlineIdeGenAi"

if REDIS_URL:
    app.config["RATELIMIT_STORAGE_OPTIONS"] = {
        "socket_connect_timeout": 5,
        "socket_timeout": 5,
        "health_check_interval": 15,
        "retry_on_timeout": True,
    }


def _rate_limit_key():
    user = getattr(request, "user", None)
    if user and isinstance(user, dict) and "sub" in user:
        return f"user:{user['sub']}"

    xff = request.headers.get("X-Forwarded-For", "")
    if xff:
        first_ip = xff.split(",")[0].strip()
        try:
            ipaddress.ip_address(first_ip)
            return f"ip:{first_ip}"
        except ValueError:
            pass

    return f"ip:{get_remote_address()}"


limiter = Limiter(
    app=app,
    key_func=_rate_limit_key,
    default_limits=["200 per day", "50 per hour"],
    on_breach=lambda limit: logging.warning(f"Rate limit hit: {limit}"),
)

_gemini_client = None
_client_lock = threading.Lock()


def get_gemini_client():
    global _gemini_client
    if _gemini_client is None:
        with _client_lock:
            if _gemini_client is None:
                _gemini_client = genai.Client()
                logging.info("Gemini client initialised")
    return _gemini_client


FALLBACK_MODELS = [
    os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
    "gemini-3.8-flash",
]


def generate_with_model_fallback(client, contents, system_instruction):
    seen = set()
    models_to_try = []
    for m in FALLBACK_MODELS:
        if m and m not in seen:
            seen.add(m)
            models_to_try.append(m)

    last_err = None
    for m in models_to_try:
        try:
            logging.info(f"Attempting generation with model: {m}")
            response = client.models.generate_content(
                model=m,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                ),
            )
            if response and response.text:
                return response.text
        except Exception as e:
            logging.warning(f"Model {m} failed: {e}. Trying fallback...")
            last_err = e
            continue
    raise last_err or RuntimeError("All Gemini models failed")


def stream_with_model_fallback(client, contents, system_instruction):
    seen = set()
    models_to_try = []
    for m in FALLBACK_MODELS:
        if m and m not in seen:
            seen.add(m)
            models_to_try.append(m)

    last_err = None
    for m in models_to_try:
        try:
            logging.info(f"Attempting stream with model: {m}")
            response = client.models.generate_content_stream(
                model=m,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                ),
            )
            # Pre-fetch the first chunk to verify the model is accessible and ready
            iterator = iter(response)
            first_chunk = None
            try:
                first_chunk = next(iterator)
            except StopIteration:
                pass

            def generator():
                if first_chunk and first_chunk.text:
                    yield first_chunk.text
                for c in iterator:
                    if c and c.text:
                        yield c.text

            return generator()
        except Exception as e:
            logging.warning(f"Model {m} stream failed: {e}. Trying fallback...")
            last_err = e
            continue
    raise last_err or RuntimeError("All Gemini models failed")


def bounded_stream(generate_fn, timeout=STREAM_TIMEOUT_SECONDS):
    start = time.monotonic()
    try:
        for chunk in generate_fn():
            if time.monotonic() - start > timeout:
                logging.warning(f"Stream timeout after {timeout}s")
                return
            yield chunk
    except Exception as e:
        logging.error(f"Stream error: {e}", exc_info=True)


EXECUTE_API_URL = os.getenv("EXECUTE_API_URL", "http://127.0.0.1:5000/api/execute")


def clean_code_fences(code_str):
    if not code_str:
        return ""
    cleaned = code_str.strip()
    code_match = re.search(r"```(?:[a-zA-Z0-9+#_.-]*\r?\n)?([\s\S]*?)```", cleaned)
    if code_match:
        cleaned = code_match.group(1).strip()
    else:
        # Strip opening markdown block if unclosed
        cleaned = re.sub(r"^```(?:[a-zA-Z0-9+#_.-]*)?\r?\n?", "", cleaned)
        cleaned = re.sub(r"\r?\n?```\s*$", "", cleaned)
        # Strip conversational preface lines if followed by code
        cleaned = re.sub(
            r"^(?:Here (?:is|are) (?:the|your) [^\n]+:\s*\r?\n+|Certainly[^\n]*\r?\n+|Sure[^\n]*\r?\n+)",
            "",
            cleaned,
            flags=re.IGNORECASE
        ).strip()
    cleaned = cleaned.replace("```", "").strip()
    return cleaned


def validate_and_repair_code(
    client, candidate_code, canonical_id, display_name, prompt, metadata=None
):
    """
    Validates generated candidate code using the live execution engine.
    If compiler/syntax error is detected, automatically invokes repair loop with error diagnostics.
    Returns: (final_code, is_validated, is_repaired, status_text, compiler_output)
    """
    cleaned_code = clean_code_fences(candidate_code)

    # 1. HTML / CSS Preview languages
    if canonical_id in ("html", "css"):
        return cleaned_code, True, False, "Accepted", "[Web Preview]"

    # 2. Executable languages: Test against real execution engine
    max_repair_attempts = 2
    current_code = cleaned_code
    was_repaired = False
    last_compiler_output = ""
    compiler_info = metadata.get("compilerInfo") if metadata else None

    for attempt in range(max_repair_attempts + 1):
        try:
            resp = requests.post(
                EXECUTE_API_URL,
                json={
                    "language": canonical_id,
                    "code": current_code,
                    "stdin": "",
                },
                timeout=25,
            )
            if resp.status_code == 200:
                res_data = resp.json()
                exit_code = res_data.get("code", 0)
                stderr = res_data.get("stderr", "") or ""
                stdout = res_data.get("stdout", "") or ""
                output = res_data.get("output", "") or ""
                last_compiler_output = stderr or stdout or output

                # Check for compilation or fatal syntax error
                has_compilation_error = (
                    "[Compilation Error" in stderr
                    or "[Compilation Error" in output
                    or "compilation error" in stderr.lower()
                    or "syntax error" in stderr.lower()
                    or "syntaxerror" in stderr.lower()
                    or "parse error" in stderr.lower()
                    or "undefined reference to" in stderr.lower()
                    or ("fatal error:" in stderr.lower())
                )

                if exit_code != 0 and stderr.strip():
                    # Ignore harmless waiting on EOF for interactive console scripts
                    if not any(
                        token in stderr
                        for token in [
                            "EOFError",
                            "NoSuchElementException",
                            "Unexpected end of input",
                        ]
                    ):
                        has_compilation_error = True

                if not has_compilation_error:
                    logging.info(
                        f"Generated code validated successfully for {display_name} ({canonical_id}) on attempt {attempt + 1}"
                    )
                    return (
                        current_code,
                        True,
                        was_repaired,
                        "Accepted",
                        last_compiler_output,
                    )

                # Error detected!
                logging.warning(
                    f"Validation error for {display_name} on attempt {attempt + 1}: {stderr[:200]}"
                )
                if attempt < max_repair_attempts:
                    logging.info(
                        f"Triggering automatic repair for {display_name} (Attempt {attempt + 1}/{max_repair_attempts})..."
                    )
                    repair_instruction = build_repair_system_instruction(
                        canonical_id, display_name, compiler_info
                    )
                    repair_contents = build_repair_contents(
                        language_id=canonical_id,
                        language_name=display_name,
                        prompt=prompt,
                        faulty_code=current_code,
                        compiler_error=stderr or output or "Compilation failed",
                        metadata=metadata,
                    )
                    repaired_raw = generate_with_model_fallback(
                        client, repair_contents, repair_instruction
                    )
                    current_code = clean_code_fences(repaired_raw)
                    was_repaired = True
                    continue
                else:
                    logging.warning(f"Repair attempts exhausted for {display_name}")
                    return (
                        current_code,
                        True,
                        was_repaired,
                        "Error",
                        last_compiler_output,
                    )
            else:
                logging.warning(
                    f"Execution API returned HTTP {resp.status_code}, skipping validation"
                )
                return current_code, False, was_repaired, "Skipped", ""
        except Exception as exec_err:
            logging.warning(
                f"Execution validation skipped due to connection: {exec_err}"
            )
            return current_code, False, was_repaired, "Skipped", ""

    return current_code, True, was_repaired, "Accepted", last_compiler_output


def get_generated_code(
    problem_description, language, editor_code=None, as_json=False, metadata=None, validate=True
):
    try:
        canonical_id, display_name = normalize_language(language)

        if canonical_id not in VALID_LANGUAGES:
            logging.warning(
                f"Unsupported language requested for generation: {language}"
            )
            return jsonify({"success": False, "error": f"Unsupported language: {language}"}), 400
        client = get_gemini_client()

        compiler_info = metadata.get("compilerInfo") if metadata else None

        prompt_contents = build_generation_contents(
            language_id=canonical_id,
            language_name=display_name,
            prompt=problem_description,
            current_code=editor_code,
            metadata=metadata,
        )
        system_instruction = build_system_instruction(
            language_id=canonical_id,
            language_name=display_name,
            compiler_info=compiler_info,
        )

        raw_code = generate_with_model_fallback(
            client, prompt_contents, system_instruction
        )
        candidate_code = clean_code_fences(raw_code)

        # Automatic Validation & Repair
        if validate:
            final_code, is_validated, is_repaired, status_text, compiler_out = (
                validate_and_repair_code(
                    client=client,
                    candidate_code=candidate_code,
                    canonical_id=canonical_id,
                    display_name=display_name,
                    prompt=problem_description,
                    metadata=metadata,
                )
            )
        else:
            final_code = candidate_code
            is_validated = False
            is_repaired = False
            status_text = "Unchecked"
            compiler_out = ""

        if as_json:
            return (
                jsonify(
                    {
                        "success": True,
                        "language": canonical_id,
                        "code": final_code,
                        "validated": is_validated,
                        "repaired": is_repaired,
                        "status": status_text,
                        "compilerOutput": compiler_out,
                    }
                ),
                200,
            )

        def stream():
            chunk_size = 120
            for i in range(0, len(final_code), chunk_size):
                yield final_code[i : i + chunk_size]

        return Response(stream_with_context(stream()), mimetype="text/plain")
    except Exception as e:
        logging.error(f"Error in get_generated_code function: {e}", exc_info=True)
        err_str = str(e)
        if "503" in err_str or "UNAVAILABLE" in err_str:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": "AI service is currently busy. Please retry in a few moments.",
                    }
                ),
                503,
            )
        if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": "AI rate limit reached. Please wait a moment before retrying.",
                    }
                ),
                429,
            )
        return (
            jsonify({"success": False, "error": f"Code generation failed: {str(e)}"}),
            500,
        )



def get_output(code, language):
    try:
        if language in languages_prompts:
            prompt = languages_prompts[language].format(
                code=code, time=utc_time_reference()
            )
        else:
            logging.warning(f"Unsupported language for get_output: {language}")
            return "Error: Language not supported."

        client = get_gemini_client()

        def stream():
            response = client.models.generate_content_stream(
                model=gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=compiler_instruction.format(language=language),
                ),
            )

            yield from bounded_stream(
                lambda: (chunk.text for chunk in response if chunk.text)
            )

        return Response(stream_with_context(stream()), mimetype="text/plain")
    except Exception as e:
        logging.error(f"Error in get_output function: {e}")
        return jsonify({"error": "Code generation failed. Please retry."}), 500


def refactor_code(code, language, output, problem_description=None):
    try:
        if language not in VALID_LANGUAGES:
            return jsonify({"error": f"Unsupported language: {language}"}), 400

        if problem_description:
            refactor_content = refactor_code_prompt_user.format(
                code=code,
                language=language,
                problem_description=problem_description,
                output=output,
            )
        else:
            refactor_content = refactor_code_prompt.format(
                code=code, language=language, output=output
            )

        client = get_gemini_client()
        system_instruction = refactor_instruction.format(language=language)
        stream_gen = stream_with_model_fallback(
            client, refactor_content, system_instruction
        )

        def stream():
            yield from bounded_stream(lambda: stream_gen)

        return Response(stream_with_context(stream()), mimetype="text/plain")
    except Exception as e:
        logging.error(f"Error in refactor_code function: {e}")
        return jsonify({"error": "Code generation failed. Please retry."}), 500


def refactor_code_html_css_js(
    language, prompt_template, params, problem_description=None
):
    try:
        if problem_description:
            formatted_prompt = prompt_template.format(
                **params, problem_description=problem_description
            )
        else:
            formatted_prompt = prompt_template.format(**params)

        client = get_gemini_client()

        stream_response = client.models.generate_content_stream(
            model=gemini_model_1,
            contents=formatted_prompt,
            config=types.GenerateContentConfig(
                system_instruction=refactor_instruction.format(language=language),
            ),
        )

        chunks = []
        start = time.monotonic()
        for chunk in stream_response:
            if time.monotonic() - start > STREAM_TIMEOUT_SECONDS:
                logging.warning("refactor_code_html_css_js stream timeout")
                chunks.append(TIMEOUT_SENTINEL)
                break

            if chunk.text:
                chunks.append(chunk.text)

        result = "".join(chunks).strip()

        return result
    except Exception as e:
        logging.error(f"refactor_code_html_css_js failed: {e}", exc_info=True)
        return ERROR_SENTINEL


def generate_html(prompt):
    formatted_prompt = html_prompt.format(prompt=prompt, time=utc_time_reference())
    client = get_gemini_client()

    def stream():
        response = client.models.generate_content_stream(
            model=gemini_model_1,
            contents=formatted_prompt,
            config=types.GenerateContentConfig(
                system_instruction=html_generate_instruction,
            ),
        )

        yield from bounded_stream(
            lambda: (chunk.text for chunk in response if chunk.text)
        )

    return Response(stream_with_context(stream()), mimetype="text/plain")


def generate_css(html_content, project_description):
    formatted_prompt = css_prompt.format(
        html_content=html_content,
        project_description=project_description,
        time=utc_time_reference(),
    )

    client = get_gemini_client()

    def stream():
        response = client.models.generate_content_stream(
            model=gemini_model_1,
            contents=formatted_prompt,
            config=types.GenerateContentConfig(
                system_instruction=css_generate_instruction,
            ),
        )

        yield from bounded_stream(
            lambda: (chunk.text for chunk in response if chunk.text)
        )

    return Response(stream_with_context(stream()), mimetype="text/plain")


def generate_js(html_content, css_content, project_description):
    formatted_prompt = js_prompt.format(
        html_content=html_content,
        css_content=css_content,
        project_description=project_description,
        time=utc_time_reference(),
    )

    client = get_gemini_client()

    def stream():
        response = client.models.generate_content_stream(
            model=gemini_model_1,
            contents=formatted_prompt,
            config=types.GenerateContentConfig(
                system_instruction=js_generate_instruction,
            ),
        )

        yield from bounded_stream(
            lambda: (chunk.text for chunk in response if chunk.text)
        )

    return Response(stream_with_context(stream()), mimetype="text/plain")


@app.before_request
def assign_request_id():
    g.request_id = request.headers.get("X-Request-ID", str(uuid.uuid4())[:8])


@app.after_request
def echo_request_id(response):
    response.headers["X-Request-ID"] = g.get("request_id", "none")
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


@app.route("/")
def index():
    logging.info("Serving index page.")
    return render_template("index.html")


@app.route("/health")
def health_check():
    return jsonify({
        "status": "ok",
        "service": "genai",
        "models": FALLBACK_MODELS
    }), 200


@app.route("/api/generate", methods=["POST"])
@app.route("/generate_code", methods=["POST"])
@limiter.limit("60 per minute; 300 per hour")
def generate_code_endpoint():
    logging.info(f"Received request for {request.path}")
    try:
        token = request.headers.get("X-Recaptcha-Token")
        if not is_human(token):
            logging.warning("reCAPTCHA verification failed for code generation.")
            abort(403, description="reCAPTCHA verification failed.")

        data = request.get_json(silent=True) or {}
        problem_description_raw = (
            data.get("prompt") or data.get("problem_description") or ""
        ).strip()
        language = (data.get("language") or "").strip()
        editor_code = data.get("currentCode") or data.get("code") or data.get("context")
        wants_json = (data.get("stream") is False) or (
            request.headers.get("Accept") == "application/json"
        )

        if not problem_description_raw:
            return jsonify({"success": False, "error": "prompt is required"}), 400
        if not language:
            return jsonify({"success": False, "error": "language is required"}), 400

        if len(problem_description_raw.encode("utf-8")) > MAX_DESCRIPTION_BYTES:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": f"prompt must be under {MAX_DESCRIPTION_BYTES} bytes",
                    }
                ),
                413,
            )

        try:
            problem_description = sanitize_prompt_input(
                problem_description_raw, MAX_DESCRIPTION_BYTES
            )
        except ValueError as e:
            return jsonify({"success": False, "error": str(e)}), 400

        if editor_code:
            try:
                editor_code = sanitize_prompt_input(editor_code, is_code=True)
            except ValueError as e:
                return jsonify({"success": False, "error": str(e)}), 400

        canonical_id, display_name = normalize_language(language)
        lang_cfg = get_language_config(canonical_id)

        metadata = {
            "languageId": canonical_id,
            "selectedLanguage": display_name,
            "monacoId": data.get("monacoId") or lang_cfg.get("monacoId"),
            "fileExtension": data.get("fileExtension") or lang_cfg.get("extension"),
            "executionProvider": data.get("executionProvider") or lang_cfg.get("executionProvider"),
            "runtime": data.get("runtime") or lang_cfg.get("runtime"),
            "compilerInfo": data.get("compilerInfo") or lang_cfg.get("compilerInfo"),
            "inputRequirements": data.get("inputRequirements", lang_cfg.get("stdinSupported", True)),
        }
        validate_flag = data.get("validateAndRepair", True)

        logging.info(
            f"Generating code for language: {display_name} ({canonical_id}), provider: {metadata.get('executionProvider')}"
        )

        return get_generated_code(
            problem_description=problem_description,
            language=canonical_id,
            editor_code=editor_code,
            as_json=wants_json,
            metadata=metadata,
            validate=validate_flag,
        )
    except Exception as e:
        logging.error(f"Error in generate endpoint: {e}", exc_info=True)
        return jsonify({"success": False, "error": "Unable to generate code"}), 500


@app.route("/get-output", methods=["POST"])
@limiter.limit("15 per minute; 150 per hour")
def get_output_api():
    logging.info("Received request for /get-output")
    try:
        token = request.headers.get("X-Recaptcha-Token")
        if not is_human(token):
            logging.warning("reCAPTCHA verification failed for /get-output.")
            abort(403, description="reCAPTCHA verification failed.")

        data = request.get_json(silent=True) or {}
        code = data.get("code")
        language = data.get("language")

        if not code or not language:
            logging.warning("Missing code or language in /get-output request.")
            return jsonify({"error": "Missing code or language"}), 400

        if len(code.encode("utf-8")) > MAX_CODE_SIZE_BYTES:
            logging.warning("Code size exceeds maximum allowed limit.")
            return (
                jsonify(
                    {"error": f"Code size exceeds the {MAX_CODE_SIZE_BYTES} byte limit"}
                ),
                413,
            )

        try:
            code = sanitize_prompt_input(code, is_code=True)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

        code = f"\n\n{code}\n\n"
        logging.info(f"Getting output for language: {language}")

        return get_output(code, language)
    except Exception as e:
        logging.error(f"Error in /get-output endpoint: {e}")
        return jsonify({"error": str(e)}), 400


@app.route("/refactor_code", methods=["POST"])
@token_required
@limiter.limit("5 per minute; 50 per hour")
def refactor_code_api():
    logging.info("Received request for /refactor_code")

    try:
        token = request.headers.get("X-Recaptcha-Token")
        if not is_human(token):
            logging.warning("reCAPTCHA verification failed for /refactor_code.")
            abort(403, description="reCAPTCHA verification failed.")

        data = request.get_json(silent=True) or {}
        code = data.get("code")
        language = data.get("language")
        problem_description_raw = data.get("problem_description")
        output = data.get("output") or ""

        try:
            output = sanitize_prompt_input(output, is_code=True)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

        if not code or not language:
            logging.warning("Missing code or language in /refactor_code request.")
            return jsonify({"error": "Missing code or language"}), 400

        if len(code.encode("utf-8")) > MAX_CODE_SIZE_BYTES:
            logging.warning("Code size exceeds maximum allowed limit.")
            return (
                jsonify(
                    {"error": f"Code size exceeds the {MAX_CODE_SIZE_BYTES} byte limit"}
                ),
                413,
            )

        try:
            code = sanitize_prompt_input(code, is_code=True)
            if problem_description_raw:
                problem_description_raw = sanitize_prompt_input(
                    problem_description_raw, MAX_DESCRIPTION_BYTES
                )
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

        logging.info(f"Refactoring code for language: {language}")

        if problem_description_raw:
            return refactor_code(code, language, output, problem_description_raw)
        else:
            return refactor_code(code, language, output)
    except Exception as e:
        logging.error(f"Error in /refactor_code endpoint: {e}")
        return jsonify({"error": str(e)}), 400


@app.route("/improve-prompt", methods=["POST"])
@token_required
@limiter.limit("30 per minute; 150 per hour")
def improve_prompt():
    logging.info("Received request for /improve-prompt")
    token = request.headers.get("X-Recaptcha-Token")

    if not is_human(token):
        logging.warning("reCAPTCHA verification failed for /improve-prompt.")
        abort(403, description="reCAPTCHA verification failed.")

    data = request.get_json(silent=True) or {}
    topic = (data.get("topic") or data.get("prompt") or "").strip()

    if not topic:
        return jsonify({"error": "Missing topic"}), 400

    try:
        topic = sanitize_prompt_input(topic)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    language = (data.get("language") or "").strip()
    if not language:
        return jsonify({"error": "Invalid or missing language"}), 400

    canonical_id, display_name = normalize_language(language)

    try:
        client = get_gemini_client()
        prompt_template = get_improve_prompt_template(
            canonical_id, display_name, topic
        )

        gemini_output = generate_with_model_fallback(
            client=client,
            contents=prompt_template,
            system_instruction=system_improve_prompt,
        )

        is_valid, parsed = validate_json(gemini_output)

        if not is_valid:
            logging.warning("JSON parsing failed for improve-prompt, using clean fallback")
            parsed = {
                "prompt_1": f"Write a complete, working {display_name} program for: {topic}",
                "prompt_2": f"Implement {topic} in {display_name} with error handling and comments",
                "prompt_3": f"Create an optimized and modular {display_name} solution for: {topic}",
            }

        logging.info(f"Successfully improved prompts for {display_name}")
        return jsonify({"prompts": parsed})
    except Exception as e:
        from werkzeug.exceptions import HTTPException

        if isinstance(e, HTTPException):
            raise
        logging.error(f"Error in /improve-prompt endpoint: {e}", exc_info=True)
        # Return fallback variations rather than failing so user can continue
        return jsonify(
            {
                "prompts": {
                    "prompt_1": f"Write a complete, working {display_name} program for: {topic}",
                    "prompt_2": f"Implement {topic} in {display_name} with clean structure",
                    "prompt_3": f"Create an optimized {display_name} solution for: {topic}",
                }
            }
        )


@app.route("/htmlcssjsgenerate-code", methods=["POST"])
@token_required
@limiter.limit("5 per minute; 50 per hour")
def htmlcssjs_generate_stream():
    logging.info("Received request for /htmlcssjsgenerate-code")

    try:
        token = request.headers.get("X-Recaptcha-Token")
        if not is_human(token):
            logging.warning(
                "reCAPTCHA verification failed for /htmlcssjsgenerate-code."
            )
            abort(403, description="reCAPTCHA verification failed.")

        data = request.get_json(silent=True) or {}
        code_type = data.get("type")
        prompt = data.get("prompt")
        html_content = data.get("htmlContent", "")
        css_content = data.get("cssContent", "")

        if not prompt:
            return jsonify({"error": "Project description is required"}), 400

        try:
            prompt = sanitize_prompt_input(prompt)

            if html_content:
                html_content = sanitize_prompt_input(html_content, is_code=True)
            if css_content:
                css_content = sanitize_prompt_input(css_content, is_code=True)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

        if code_type not in {"html", "css", "js"}:
            return jsonify({"error": "Invalid or missing type parameter"}), 400

        logging.info(f"Generating {code_type} code")

        generators = {
            "html": lambda: generate_html(prompt),
            "css": lambda: generate_css(html_content, prompt),
            "js": lambda: generate_js(html_content, css_content, prompt),
        }

        return generators[code_type]()
    except Exception as e:
        logging.error(f"Error in /htmlcssjsgenerate-code endpoint: {e}")
        return jsonify({"error": f"An unexpected error occurred: {str(e)}"}), 500


@app.route("/htmlcssjsrefactor-code", methods=["POST"])
@token_required
@limiter.limit("5 per minute; 50 per hour")
def htmlcssjs_refactor():
    logging.info("Received request for /htmlcssjsrefactor-code")

    try:
        token = request.headers.get("X-Recaptcha-Token")
        if not is_human(token):
            logging.warning(
                "reCAPTCHA verification failed for /htmlcssjsrefactor-code."
            )
            abort(403, description="reCAPTCHA verification failed.")

        data = request.get_json(silent=True) or {}
        html_content = data.get("html", "")
        css_content = data.get("css", "")
        js_content = data.get("js", "")

        if len(html_content.encode("utf-8")) > MAX_CODE_SIZE_BYTES:
            logging.warning("HTML content exceeds size limit.")
            return (
                jsonify(
                    {
                        "error": f"HTML content exceeds the {MAX_CODE_SIZE_BYTES} byte limit."
                    }
                ),
                413,
            )

        if len(css_content.encode("utf-8")) > MAX_CODE_SIZE_BYTES:
            logging.warning("CSS content exceeds size limit.")
            return (
                jsonify(
                    {
                        "error": f"CSS content exceeds the {MAX_CODE_SIZE_BYTES} byte limit."
                    }
                ),
                413,
            )

        if len(js_content.encode("utf-8")) > MAX_CODE_SIZE_BYTES:
            logging.warning("JS content exceeds size limit.")
            return (
                jsonify(
                    {
                        "error": f"JS content exceeds the {MAX_CODE_SIZE_BYTES} byte limit."
                    }
                ),
                413,
            )

        try:
            if html_content:
                html_content = sanitize_prompt_input(html_content, is_code=True)
            if css_content:
                css_content = sanitize_prompt_input(css_content, is_code=True)
            if js_content:
                js_content = sanitize_prompt_input(js_content, is_code=True)
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

        code_type = data.get("type")
        problem_description_raw = data.get("problem_description")
        problem_description = (
            problem_description_raw.strip() if problem_description_raw else None
        )

        if problem_description:
            if len(problem_description.encode("utf-8")) > MAX_DESCRIPTION_BYTES:
                return (
                    jsonify(
                        {
                            "error": f"problem_description must be under {MAX_DESCRIPTION_BYTES} bytes"
                        }
                    ),
                    413,
                )

            try:
                problem_description = sanitize_prompt_input(
                    problem_description, MAX_DESCRIPTION_BYTES
                )
            except ValueError as e:
                return jsonify({"error": str(e)}), 400

        if not code_type:
            return jsonify({"error": "Type is required."}), 400

        if code_type == "css" and not html_content:
            return (
                jsonify({"error": "HTML content is required for CSS refactoring."}),
                400,
            )

        if code_type == "js" and (not html_content or not css_content):
            return (
                jsonify({"error": "HTML and CSS are required for JS refactoring."}),
                400,
            )

        logging.info(f"Refactoring htmlcssjs code for type: {code_type}")

        if code_type == "html":
            if problem_description:
                html_content_refactored = refactor_code_html_css_js(
                    "html",
                    refactor_html_prompt_user,
                    {"html_content": html_content},
                    problem_description,
                )
            else:
                html_content_refactored = refactor_code_html_css_js(
                    "html", refactor_html_prompt, {"html_content": html_content}
                )

            if TIMEOUT_SENTINEL in html_content_refactored:
                return (
                    jsonify({"error": "Refactoring took too long – try smaller input"}),
                    504,
                )

            if html_content_refactored == ERROR_SENTINEL:
                return jsonify({"error": "AI refactoring failed. Please retry."}), 502

            match = re.search(CODE_REGEX, html_content_refactored, re.DOTALL)
            html_content_refactored = match.group(1) if match else html_content

            return jsonify({"html": html_content_refactored})
        elif code_type == "css":
            if problem_description:
                css_content_refactored = refactor_code_html_css_js(
                    "css",
                    refactor_css_prompt_user,
                    {"html_content": html_content, "css_content": css_content},
                    problem_description,
                )

            else:
                css_content_refactored = refactor_code_html_css_js(
                    "css",
                    refactor_css_prompt,
                    {"html_content": html_content, "css_content": css_content},
                )

            if TIMEOUT_SENTINEL in css_content_refactored:
                return (
                    jsonify({"error": "Refactoring took too long – try smaller input"}),
                    504,
                )

            if css_content_refactored == ERROR_SENTINEL:
                return jsonify({"error": "AI refactoring failed. Please retry."}), 502

            match = re.search(CODE_REGEX, css_content_refactored, re.DOTALL)
            css_content_refactored = match.group(1) if match else css_content

            return jsonify({"css": css_content_refactored})
        elif code_type == "js":
            if problem_description:
                js_content_refactored = refactor_code_html_css_js(
                    "js",
                    refactor_js_prompt_user,
                    {
                        "html_content": html_content,
                        "css_content": css_content,
                        "js_content": js_content,
                    },
                    problem_description,
                )

            else:
                js_content_refactored = refactor_code_html_css_js(
                    "js",
                    refactor_js_prompt,
                    {
                        "html_content": html_content,
                        "css_content": css_content,
                        "js_content": js_content,
                    },
                )

            if TIMEOUT_SENTINEL in js_content_refactored:
                return (
                    jsonify({"error": "Refactoring took too long – try smaller input"}),
                    504,
                )

            if js_content_refactored == ERROR_SENTINEL:
                return jsonify({"error": "AI refactoring failed. Please retry."}), 502

            match = re.search(CODE_REGEX, js_content_refactored, re.DOTALL)
            js_content_refactored = match.group(1) if match else js_content

            return jsonify({"js": js_content_refactored})
        else:
            return (
                jsonify(
                    {
                        "error": "Please provide the appropriate content for the requested type."
                    }
                ),
                400,
            )

    except Exception as e:
        logging.error(f"Error in /htmlcssjsrefactor-code endpoint: {e}")
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(debug=True, host="0.0.0.0", port=port)
