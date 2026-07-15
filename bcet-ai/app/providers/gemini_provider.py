"""
bcet-ai/app/providers/gemini_provider.py

MIGRATED (this pass) from `google-generativeai` to `google-genai`.
`google-generativeai` is fully end-of-life — no more updates or bug fixes,
per Google's own deprecation notice (confirmed current as of writing this).
`google-genai` is the actively maintained, unified replacement SDK.

MODEL NAME FIXED (this pass): `gemini-2.5-flash` returned a 404
("no longer available to new users") — Google's lineup has moved on to
the Gemini 3 family since that name was chosen. Using `gemini-flash-latest`
instead: it's an auto-updating alias Google points at their current
recommended Flash-tier model, so this file won't need another manual
model-name fix every time Google ships a new generation.
Trade-off: Google's docs note "-latest" aliases can be experimental /
subject to change without notice — fine for a college project, but if
this ever goes to real production traffic, pin to an explicit dated/
versioned model name instead (check https://ai.google.dev/gemini-api/docs/models
for the current stable name) so a Google-side update can't change your
app's behavior out from under you without you choosing to upgrade.

The public interface of this file is unchanged: `generate(prompt: str) -> str`.
Nothing in app/agents/*.py needs to change because of this migration — they
only ever call generate(), never touch the SDK directly. That isolation was
the whole point of keeping this in its own file (see original Phase 2 note
below).

Phase 2 note (kept): this file exists so swapping providers later
(OpenAI/Claude/local model) only touches this one file, never the routers,
agents, or Node side.
"""
from google import genai
from app.config import GEMINI_API_KEYS, GEMINI_MODEL_NAME

_clients = [genai.Client(api_key=key) for key in GEMINI_API_KEYS]
_MODEL_NAME = GEMINI_MODEL_NAME


def generate(prompt: str) -> str:
    last_error = None
    for client in _clients:
        try:
            response = client.models.generate_content(model=_MODEL_NAME, contents=prompt)
            return response.text
        except Exception as exc:
            last_error = exc
            continue

    raise RuntimeError(f"All Gemini API keys failed for model {_MODEL_NAME}: {last_error}")
