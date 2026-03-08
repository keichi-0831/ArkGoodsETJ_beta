import sys
sys.stdout.reconfigure(encoding='utf-8')
with open('index.html','r',encoding='utf-8') as f:
    content = f.read()
start = content.find('auth-panel card')
s2 = content.rfind('<', 0, start)
chunk = content[s2:s2+3000]
print(chunk)
