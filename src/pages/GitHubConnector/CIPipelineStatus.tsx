import { Card } from '../../components/ui/Card';
import { CIPipelineList } from './CIPipelineList';

export function CIPipelineStatus() {
  return (
    <Card variant="glass" className="p-4">
      <CIPipelineList />
    </Card>
  );
}
