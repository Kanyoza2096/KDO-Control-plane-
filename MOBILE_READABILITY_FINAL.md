# KDO Mobile Readability Final Pass

## Objective
Make smartphone readability a permanent KDO operator-system requirement: dense enterprise information is acceptable; microscopic operator text is not.

## Changes
- Added a mobile typography safety floor at <=900px.
- Legacy/Tailwind `text-[6px]` through `text-[10px]` utilities are raised to 11px on mobile.
- `text-[11px]` is raised to 12px and `text-[12px]` to 13px on mobile.
- Mission Control, command-center, telemetry and evidence labels receive readable 11px+ sizing.
- Primary metric values are kept at 18px+ in affected compact modules.
- Mobile bottom-navigation labels are 13px.
- Existing larger titles/values remain larger and are not reduced.
- Inputs/selects/textareas remain 15px for mobile usability.
- Existing mobile scroll-owner and safe-area architecture is preserved.

## Static validation
- CSS brace balance: PASS (1334/1334)
- Mission Center certification: PASS
- Route contract: PASS
- Route drift: PASS (382 backend / 159 frontend / 0 failures / 0 warnings)
- Runtime contract: PASS
- Authority/posture: PASS
- Capability/navigation: PASS
- Transaction reconciliation: PASS
- Event reconciliation: PASS
- Governed mutations: PASS
- Identity: PASS
- Command contract: PASS
- IPC-20: PASS (production autonomy remains NOT_PROVEN)
- KCPG contract/domain/transport: PASS
- Guardian/autonomy: PASS

## Important remaining validation
The repository still contains compact text utility classes because desktop/legacy surfaces retain their design tokens. On smartphone widths, the new mobile safety floor overrides those classes. A dependency-complete production build and physical-device visual validation remain required before production certification.
