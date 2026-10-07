export const designTokens = {
  motion: {
    instant: 0,
    fast: 120,
    normal: 180,
    deliberate: 280,
  },
  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.25rem',
  },
  typography: {
    monoLabel: 'font-mono text-[8px] font-bold tracking-[0.12em]',
    monoMeta: 'font-mono text-[9px] tracking-[0.08em]',
    body: 'text-xs leading-5',
  },
  focus: {
    ring: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
  },
  surfaces: {
    canvas: 'bg-[#050811]',
    elevated: 'border border-white/[0.08] bg-[#0a0f19]/90',
    interactive: 'border border-white/[0.09] bg-white/[0.025] hover:bg-white/[0.045]',
    panel: 'border border-white/10 bg-[#080c14]',
    inset: 'border border-white/5 bg-black/20',
    divider: 'border-white/10',
  },
  visual: {
    contentGutter: 'clamp(0.75rem, 1.8vw, 1.5rem)',
    sectionGap: 'clamp(0.75rem, 1.5vw, 1.25rem)',
    controlHeight: '2.5rem',
    mobileControlHeight: '3rem',
    focusGlow: '0 0 0 3px rgba(34,211,238,0.12)',
  },
} as const;

export type SemanticTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'critical';

export const semanticToneClasses: Record<SemanticTone, string> = {
  neutral: 'border-white/10 bg-white/[0.02] text-slate-400',
  info: 'border-cyan-400/20 bg-cyan-400/[0.04] text-cyan-300',
  success: 'border-emerald-400/20 bg-emerald-400/[0.04] text-emerald-300',
  warning: 'border-amber-400/20 bg-amber-400/[0.04] text-amber-300',
  danger: 'border-rose-400/20 bg-rose-400/[0.04] text-rose-300',
  critical: 'border-fuchsia-400/20 bg-fuchsia-400/[0.04] text-fuchsia-300',
};
