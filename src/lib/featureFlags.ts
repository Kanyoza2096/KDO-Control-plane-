/**
 * Production feature flags for the control plane.
 */
export function isProductionBuild(): boolean {
  try {
    return Boolean(import.meta.env?.PROD);
  } catch {
    return false;
  }
}

/**
 * Experimental pages: hidden in production unless localStorage override is set.
 * In development they show by default.
 */
export function showExperimentalPages(): boolean {
  try {
    if (typeof window !== 'undefined') {
      const override = localStorage.getItem('show_experimental_pages');
      if (override === '1' || override === 'true') return true;
      if (override === '0' || override === 'false') return false;
    }
    // Explicit: production defaults to hidden
    if (isProductionBuild()) return false;
    return true;
  } catch {
    return !isProductionBuild();
  }
}

export function setShowExperimentalPages(on: boolean) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('show_experimental_pages', on ? '1' : '0');
  }
}

/** Force-hide experimental in prod builds regardless of prior override (optional hard mode). */
export function enforceProductionNavigation(): boolean {
  return isProductionBuild() && localStorage.getItem('force_hide_experimental') === '1';
}
