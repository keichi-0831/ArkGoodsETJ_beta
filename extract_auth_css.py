with open(r'd:\Documents\Desktop\舟谷一体机测试服\style.css', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'auth' in line.lower():
        start = max(0, i-2)
        end = min(len(lines), i+8)
        for j in range(start, end):
            print(f"{j+1}: {lines[j]}", end='')
        print("\n---")
