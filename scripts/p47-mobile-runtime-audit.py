#!/usr/bin/env python3
"""KDO P47 static mobile/runtime excellence audit."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'

pages = list((SRC / 'pages').rglob('*.tsx'))
css = list(SRC.rglob('*.css'))
all_text = ''
for path in css + list(SRC.rglob('*.tsx')):
    try:
        all_text += '\n' + path.read_text(errors='ignore')
    except OSError:
        pass

checks = {}
checks['page_inventory'] = len(pages) >= 200
checks['mobile_page_scroll_override'] = '.kdo-page-scroll { display: block !important' in (SRC / 'styles' / 'components.css').read_text()
checks['mobile_shell_no_overflow_trap'] = 'height: auto !important; max-height: none !important; overflow: visible !important' in (SRC / 'styles' / 'components.css').read_text()
checks['desktop_scroll_preserved'] = 'md:overflow-y-auto' in (ROOT / 'src' / 'App.tsx').read_text()
checks['mobile_topbar_flow'] = '.kdo-topbar { position: relative !important' in (SRC / 'styles' / 'components.css').read_text()
checks['no_mobile_bottom_nav_component'] = 'return null' in (SRC / 'components' / 'layout' / 'MobileBottomNav.tsx').read_text(errors='ignore')
checks['mobile_touch_scroll_not_forced_nested'] = 'md:overscroll-y-contain' in (ROOT / 'src' / 'App.tsx').read_text()
checks['reduced_motion'] = 'prefers-reduced-motion' in (SRC / 'styles' / 'components.css').read_text()
checks['page_fixed_count_bounded'] = len(re.findall(r'\bposition:\s*fixed\b|\bfixed\s+(?:inset|top|bottom|left|right)', '\n'.join(p.read_text(errors='ignore') for p in pages))) <= 12
checks['no_page_sticky'] = not re.search(r'\bposition:\s*sticky\b|\bsticky\s+(?:top|bottom)', '\n'.join(p.read_text(errors='ignore') for p in pages))
page_text = '\n'.join(str(p.relative_to(SRC)) + '\n' + p.read_text(errors='ignore') for p in pages if 'Auth/' not in str(p.relative_to(SRC)))
checks['no_page_height_trap'] = not re.search(r'\b(?:h-screen|h-dvh|h-\[100dvh\]|max-h-screen)\b', page_text)

print(f'pages_scanned={len(pages)}')
for k, v in checks.items():
    print(f'{k}: {"PASS" if v else "FAIL"}')

if not all(checks.values()):
    raise SystemExit(1)
