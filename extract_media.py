with open('style.css', 'r', encoding='utf-8') as f:
    css = f.read()

# Find all @media queries and their content
import re

# Find media query positions
media_starts = []
for m in re.finditer(r'@media', css):
    media_starts.append(m.start())

print(f"Found {len(media_starts)} @media queries\n")

for idx, start in enumerate(media_starts):
    # Get the media query line
    line_end = css.index('{', start)
    query = css[start:line_end+1].strip()
    
    # Find matching closing brace
    depth = 0
    i = line_end
    while i < len(css):
        if css[i] == '{':
            depth += 1
        elif css[i] == '}':
            depth -= 1
            if depth == 0:
                break
        i += 1
    
    block = css[start:i+1]
    
    # Check if auth-related content exists in this block
    if 'auth' in block.lower():
        print(f"=== Media Query #{idx+1} (has auth styles) ===")
        print(f"Query: {query}")
        print(f"Length: {len(block)} chars")
        print(f"Position: {start}-{i+1}")
        
        # Extract just auth-related rules from this block
        lines = block.split('\n')
        auth_lines = []
        capturing = False
        brace_d = 0
        for line in lines:
            if 'auth' in line.lower() or 'sync' in line.lower():
                capturing = True
            if capturing:
                auth_lines.append(line)
                brace_d += line.count('{') - line.count('}')
                if brace_d <= 0 and len(auth_lines) > 1:
                    capturing = False
                    brace_d = 0
                    auth_lines.append('')
        
        print("Auth-related rules:")
        print('\n'.join(auth_lines))
        print()
    else:
        print(f"=== Media Query #{idx+1} (no auth) ===")
        print(f"Query: {query}")
        print()
