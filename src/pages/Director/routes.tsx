import { Route, Routes } from 'react-router-dom';
import { DirectorLanding } from './DirectorLanding';
import { SystemPage } from './system/SystemPage';
import { DirectorTabs } from './DirectorTabs';
import { PageContainer } from '../../components/layout/PageContainer';

function Placeholder({ title, detail }: { title: string; detail: string }) {
  return (
    <PageContainer>
      <div className="elite-specialist-page elite-director-page">
        <DirectorTabs />
        <div className="mt-6 rounded-lg border border-white/10 bg-black/40 p-6">
          <div className="text-lg font-medium text-zinc-100">{title}</div>
          <div className="mt-1 text-sm text-zinc-400">{detail}</div>
        </div>
      </div>
    </PageContainer>
  );
}

export function DirectorRoutes() {
  return (
    <Routes>
      <Route path="/director" element={<DirectorLanding />} />
      <Route path="/director/system" element={<SystemPage />} />
      <Route
        path="/director/activity"
        element={<Placeholder title="Activity" detail="Read-only. Sub-page not built yet." />}
      />
      <Route
        path="/director/learning"
        element={<Placeholder title="Learning" detail="Read-only. Sub-page not built yet." />}
      />
      <Route
        path="/director/capabilities"
        element={<Placeholder title="Capabilities" detail="Read + governed writes. Sub-page not built yet." />}
      />
      <Route
        path="/director/diagnostics"
        element={<Placeholder title="Diagnostics" detail="Read-only. Sub-page not built yet." />}
      />
    </Routes>
  );
}
