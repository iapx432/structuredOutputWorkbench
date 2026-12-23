
import json
from pathlib import Path
from tokenizers import Tokenizer

MODEL = "Qwen/Qwen3.5-4B"

REVISION = (
    "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a"
)

# Load the same pinned tokenizer repository revision.
tokenizer = Tokenizer.from_pretrained(
    MODEL,
    revision=REVISION
)

# Use exactly the same test strings as the browser test.
samples = {
    "Short question":
        "Plan a journey tomorrow at 3pm",

    "Address and time":
        "17 Blockfield Close, Perry Bar, Birmingham, B12 6BS 3pm tomorrow",

    "Long question":
        "Plan me the quickest journey to Flat 4, 27 Spinney Lane, Welwyn Garden City, Hertfordshire, HR13 7DV, to arrive next Thursday afternoon at 8."
}

# Load the saved Ollama response.
raw = json.loads(
    Path("test-data/RawResponse-1.json").read_text(
        encoding="utf-8"
    )
)

samples["Actual thinking"] = raw["message"]["thinking"]
samples["Actual content"] = raw["message"]["content"]

print(f"Model: {MODEL}")
print(f"Revision: {REVISION}")
print()

results = {}

for name, text in samples.items():
    encoding = tokenizer.encode(
        text,
        add_special_tokens=False
    )

    results[name] = len(encoding.ids)

    print(
        f"{name:24} "
        f"Characters: {len(text):5} "
        f"Tokens: {len(encoding.ids):5}"
    )

print()
print("Derived channel sum:",
      results["Actual thinking"] +
      results["Actual content"])

print("Ollama eval_count:", raw["eval_count"])
