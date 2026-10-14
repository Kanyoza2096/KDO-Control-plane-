from pathlib import Path
import re, json
ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / 'src' / 'pages'
patterns = {
    'hardcoded_runtime': re.compile(r"useState\((?:\d+|'[^']*(?:GB|minutes|hours|cycles|%|ms)'|\"[^\"]*(?:GB|minutes|hours|cycles|%|ms)\")"),
    'mock_words': re.compile(r'\b(mock|dummy|fake|simulated|synthetic|sample data|demo data)\b', re.I),
    'randomness': re.compile(r'Math\.random\(|faker|chance\.', re.I),
}
rows=[]
for f in sorted(PAGES.rglob('*.tsx')):
    s=f.read_text(errors='ignore')
    hits={k:len(p.findall(s)) for k,p in patterns.items() if p.search(s)}
    if hits:
        rows.append({'page':str(f.relative_to(ROOT)).replace('\\','/'),'signals':hits})
print(json.dumps({'pages_scanned':len(list(PAGES.rglob('*.tsx'))),'flagged_pages':len(rows),'rows':rows},indent=2))
