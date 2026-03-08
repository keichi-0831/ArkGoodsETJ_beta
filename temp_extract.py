import re, os
base = os.path.dirname(os.path.abspath(__file__))

# Extract auth-panel from index.html
with open(os.path.join(base, 'index.html'), 'r', encoding='utf-8') as f:
    content = f.read()

m = re.search(r'(<section class="auth-panel.*?</section>)', content, re.DOTALL)
if m:
    print("=== AUTH PANEL HTML ===")
    print(m.group(1))
else:
    print("AUTH PANEL NOT FOUND")

# Extract auth-related CSS
with open(os.path.join(base, 'style.css'), 'r', encoding='utf-8') as f:
    css = f.read()

# Find all auth-related CSS blocks
blocks = re.findall(r'([^\n]*auth[^\{]*\{[^}]*\})', css, re.IGNORECASE)
print("\n=== AUTH CSS BLOCKS ===")
for b in blocks:
    print(b)
    print()

# Also find media queries that might contain auth
media_blocks = re.findall(r'(@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\})', css)
print("\n=== MEDIA QUERIES ===")
for mb in media_blocks:
    if 'auth' in mb.lower():
        print(mb)
        print()
