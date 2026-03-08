import re

with open('index.html', 'r', encoding='utf-8') as f:
    c = f.read()

# Extract auth-panel section
m = re.search(r'<section class="auth-panel.*?</section>', c, re.DOTALL)
if m:
    print(m.group())
else:
    print("NOT FOUND")

print("\n\n=== CSS auth styles ===\n")

with open('style.css', 'r', encoding='utf-8') as f:
    css = f.read()

# Extract auth-related CSS
for m in re.finditer(r'[^\n]*auth[^\{]*\{[^}]*\}', css, re.DOTALL):
    print(m.group())
    print()

# Also check for mobile media queries
print("\n=== Media queries ===\n")
for m in re.finditer(r'@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}', css):
    print(m.group())
    print()
