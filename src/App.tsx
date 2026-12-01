import { AppShell } from '@/components/layout/app-shell';
import { GlobalOverlays } from '@/components/layout/global-overlays';
import { JobBar } from '@/components/layout/job-bar';
import { CuttingSchedulePage } from '@/pages/cutting-schedule-page';
import { InventoryPage } from '@/pages/inventory-page';
import { JobMaterialsPage } from '@/pages/job-materials-page';
import { LoginPage } from '@/pages/login-page';
import { ManualCuttingPage } from '@/pages/manual-cutting-page';
import { ProfilePage } from '@/pages/profile-page';
import { ReceivingPage } from '@/pages/receiving-page';
import { SettingsPage } from '@/pages/settings-page';
import { useApp } from '@/state/app-store';

export function App() {
  const { user, page, job } = useApp();

  if (!user)
    return (
      <>
        <LoginPage />
        <GlobalOverlays />
      </>
    );

  const isJobPage = page === 'jobs' || page === 'cutting' || page === 'schedule';
  const fill = page === 'cutting' || page === 'schedule';

  return (
    <>
      <AppShell fill={fill}>
        {isJobPage && <JobBar />}
        {page === 'inventory' && <InventoryPage />}
        {page === 'receiving' && <ReceivingPage />}
        {page === 'jobs' && <JobMaterialsPage key={job.id} />}
        {page === 'cutting' && <ManualCuttingPage key={job.id} />}
        {page === 'schedule' && <CuttingSchedulePage key={job.id} />}
        {page === 'settings' && <SettingsPage />}
        {page === 'profile' && <ProfilePage key={user.username} />}
      </AppShell>
      <GlobalOverlays />
    </>
  );
}
