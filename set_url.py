# Before publishing: python set_url.py https://USERNAME.github.io/tchmind
# Safe to run again with another address.
import re
import sys

if len(sys.argv) != 2 or not sys.argv[1].startswith(("https://", "http://localhost")):
    sys.exit("Usage: python set_url.py https://USERNAME.github.io/tchmind")
new = sys.argv[1].rstrip("/") + "/partner/auditor"
for name in ("tchmind.hocon", "tchmind.network.json"):
    with open(name, encoding="utf-8") as f:
        text = f.read()
    text, count = re.subn(r'https?://[^"\\\s]+/partner/auditor', new, text)
    if not count:
        sys.exit(f"No partner address found in {name}")
    with open(name, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
print("Partner address set to", new)
