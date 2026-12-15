from pathlib import Path
import sys
p=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
s=p.read_text(encoding='utf-8')
old="if(activeTier==='focus'?(pts.length<3||len<22):(pts.length<2||len<22))continue;"
new="if(activeTier==='focus'?(pts.length<3||len<22):(pts.length<2||len<10))continue;"
assert s.count(old)==1, 'Renderer threshold must have exactly one anchored occurrence; STOP'
p.write_text(s.replace(old,new,1),encoding='utf-8')
print('PATCH_OK regional-only length threshold 22 -> 10 px; focus unchanged')
