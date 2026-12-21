import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../../ui/Card';
import { teamRoles } from './team';
import type { CompanyTeam } from './useCompanyTeam';

export function TeamStatistics({ team }: { team: CompanyTeam }) {
  const { t, members } = team;
  const roles = teamRoles.map(role => ({ name: t(role), value: members.filter(row => row.role === role && row.status === 'active').length }));
  const statuses = (['active', 'invited', 'inactive', 'expired'] as const).map(status => ({
    name: t(status), value: members.filter(row => row.status === status).length,
  })).filter(row => row.value > 0);
  return <section className="grid gap-3 xl:grid-cols-12">
    <Card className="shadow-none xl:col-span-7">
      <h2 className="text-sm font-black">{t('roleStats')}</h2>
      <div className="mt-3 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={roles} layout="vertical" margin={{ left: 20, right: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} horizontal={false} />
            <XAxis type="number" allowDecimals={false} fontSize={10} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={90} fontSize={11} axisLine={false} tickLine={false} />
            <Tooltip cursor={false} />
            <Bar dataKey="value" name={t('activeMembers')} fill="#8b5cf6" radius={[0, 5, 5, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
    <Card className="shadow-none xl:col-span-5">
      <h2 className="text-sm font-black">{t('statusStats')}</h2>
      <div className="mt-3 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={statuses} dataKey="value" nameKey="name" innerRadius={55} outerRadius={86} paddingAngle={3}>
              {statuses.map((row, i) => <Cell key={row.name} fill={['#10b981','#f59e0b','#64748b','#ef4444'][i]} />)}
            </Pie>
            <Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Card>
  </section>;
}
