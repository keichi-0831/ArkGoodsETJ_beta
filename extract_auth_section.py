import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Extract auth-panel section
m = re.search(r'(<section class="auth-panel[\s\S]*?</section>)', content)
if m:
    print(m.group(1))
else:
    print("NOT FOUND")
