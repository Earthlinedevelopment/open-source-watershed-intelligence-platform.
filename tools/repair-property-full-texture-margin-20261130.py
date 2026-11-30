from pathlib import Path
p=Path('index.html')
s=p.read_text(encoding='utf-8')
a='const cellM=Math.max(0.25,Number(M.cellM)||1),margin=5/cellM;'
b='const cellM=Math.max(0.25,Number(M.cellM)||1),margin=12/cellM;'
if s.count(a)!=1: raise SystemExit('REFUSE: exact 5m target buffer anchor not found')
s=s.replace(a,b,1)
assert s.count('margin=12/cellM')==1
p.write_text(s,encoding='utf-8')
print('PASS: Property target clearance now includes 12m margin for full 9m textured footprint and miter.')
