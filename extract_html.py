with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Extract auth-panel HTML
start = content.find('<section class="auth-panel card">')
if start == -1:
    print('NOT FOUND')
else:
    depth = 0
    i = start
    end = len(content)
    while i < len(content):
        if content[i:i+8] == '<section':
            depth += 1
        elif content[i:i+10] == '</section>':
            depth -= 1
            if depth == 0:
                end = i + 10
                break
        i += 1
    with open('auth_html_extract.txt', 'w', encoding='utf-8') as out:
        out.write(content[start:end])
    print(f'Extracted {end-start} chars to auth_html_extract.txt')

# Extract auth-related CSS
with open('style.css', 'r', encoding='utf-8') as f:
    css = f.read()

lines = css.split('\n')
auth_css = []
capture = False
brace_depth = 0
for line in lines:
    if 'auth' in line.lower() or 'sync' in line.lower() or 'cloud' in line.lower():
        capture = True
    if capture:
        auth_css.append(line)
        brace_depth += line.count('{') - line.count('}')
        if brace_depth <= 0:
            capture = False
            brace_depth = 0
            auth_css.append('')

with open('auth_css_extract.txt', 'w', encoding='utf-8') as out:
    out.write('\n'.join(auth_css))
print(f'Extracted auth CSS to auth_css_extract.txt')
