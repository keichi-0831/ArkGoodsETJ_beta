content = open('style.css', 'r', encoding='utf-8').read()
lines = content.split('\n')

# Find lines with auth-panel outside @media blocks
depth = 0
in_media = False
media_start = -1
for i, line in enumerate(lines):
    stripped = line.strip()
    if stripped.startswith('@media'):
        in_media = True
        media_start = i
        depth = 0
    
    depth += line.count('{') - line.count('}')
    
    if in_media and depth <= 0:
        in_media = False
    
    if 'auth-' in stripped and not in_media:
        print(f"Line {i+1}: {line.rstrip()}")
