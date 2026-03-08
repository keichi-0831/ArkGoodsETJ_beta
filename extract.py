import re
content = open('index.html', 'r', encoding='utf-8').read()
m = re.search(r'(?s)<section class="auth-panel.*?</section>', content)
print(m.group(0) if m else 'NOT FOUND')
