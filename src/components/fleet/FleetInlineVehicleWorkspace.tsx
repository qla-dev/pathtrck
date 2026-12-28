import type { ComponentProps } from 'react';
import { useFleetScope } from './FleetOperationsPanel';
import { FleetWorkspace } from './FleetWorkspace';

type Props = Pick<ComponentProps<typeof FleetWorkspace>, 'lang' | 'onChanged' | 'onOpenLog'> & {
  scope: ReturnType<typeof useFleetScope>;
  company: number;
  id: number;
  inlineVehicle: NonNullable<ComponentProps<typeof FleetWorkspace>['inlineVehicle']>;
};

export function FleetInlineVehicleWorkspace({ scope, company, id, inlineVehicle, ...props }: Props) {
  const recordScope = useFleetScope(company !== scope.company, company, scope.companies);
  return <FleetWorkspace
    {...props}
    scope={company === scope.company ? scope : recordScope}
    depot=""
    detailTarget={{ id, tab: 'command' }}
    inlineVehicle={inlineVehicle}
  />;
}
