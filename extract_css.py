import re

with open('style.css', 'r', encoding='utf-8') as f:
    content = f.read()

# Find all auth-panel related CSS blocks
lines = content.split('\n')
in_block = False
brace_count = 0
result = []
for i, line in enumerate(lines):
    if 'auth-' in line and not in_block:
        in_block = True
        brace_count = 0
        result.append(f"--- Line {i+1} ---")
    if in_block:
        result.append(line)
        brace_count += line.count('{') - line.count('}')
        if brace_count <= 0 and '{' in ''.join(result[-5:]):
            in_block = False
            result.append('')

print('\n'.join(result))
