"""
OpenAI-compatible provider calls for Groq and OpenRouter.

Both services expose /chat/completions, so the rest of the app can keep a
single generate(prompt) interface and stay provider-agnostic.
"""
import json
from typing import Optional
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def generate_chat_completion(
    *,
    base_url: str,
    api_key: str,
    model: str,
    prompt: str,
    extra_headers: Optional[dict] = None,
    timeout_seconds: int = 45,
) -> str:
    if not api_key:
        raise RuntimeError("Missing API key")

    payload = {
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": prompt,
            }
        ],
        "temperature": 0.2,
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "BCET-Connect-AI/1.0",
    }
    if extra_headers:
        headers.update(extra_headers)

    request = Request(
        f"{base_url.rstrip('/')}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        with urlopen(request, timeout=timeout_seconds) as response:
            data = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        details = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Provider HTTP {exc.code}: {details[:500]}") from exc
    except URLError as exc:
        raise RuntimeError(f"Provider network error: {exc.reason}") from exc

    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise RuntimeError(f"Provider returned unexpected response shape: {data}") from exc
