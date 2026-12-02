import { Page } from '../../components/ui';
import { StopwatchPanel } from '../performance/StopwatchPanel';
import { useStopwatch } from '../performance/useStopwatch';

export default function StopwatchPage() {
  const sw = useStopwatch();
  return (
    <Page title="Stoppuhr" back="/tools">
      <StopwatchPanel sw={sw} />
      <p className="mt-3 px-1 text-sm text-slate-500">Zeiten direkt Schülern zuordnen: Klasse → Leistung → Disziplin öffnen.</p>
    </Page>
  );
}
