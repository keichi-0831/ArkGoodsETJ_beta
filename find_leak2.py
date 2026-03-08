content = open('style.css', 'r', encoding='utf-8').read()
lines = content.split('\n')
total = len(lines)
print(f"Total lines: {total}")

# Find all @media blocks
depth = 0
in_media = False
for i, line in enumerate(lines):
    stripped = line.strip()
    if stripped.startswith('@media'):
        in_media = True
        print(f"\n=== @media starts at line {i+1}: {stripped[:60]}")
        depth = 0
    
    depth += line.count('{') - line.count('}')
    
    if in_media and depth <= 0:
        print(f"=== @media ends at line {i+1}")
        in_media = False

# Show everything after line 532 that has auth
print("\n\n=== Auth lines after line 532 (outside known desktop styles) ===")
depth = 0
in_media = False
for i, line in enumerate(lines):
    stripped = line.strip()
    if stripped.startswith('@media'):
        in_media = True
        depth = 0
    depth += line.count('{') - line.count('}')
    if in_media and depth <= 0:
        in_media = False
    
    if i >= 532 and 'auth' in stripped.lower() and not in_media:
        print(f"Line {i+1}: {line.rstrip()}")
