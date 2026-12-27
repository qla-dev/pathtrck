import { useEffect, useMemo, useState } from 'react';
import { useApiList } from '../../../hooks/useApiList';
import { restoreFormValue, useFormRecovery } from '../../../hooks/useFormRecovery';
import { api, ApiError, type ApiUser, type CompanyTeamLicences } from '../../../services/api';
import type { Language, UserSubscription } from '../../../types';
import { useWorkspace } from '../../workspace/useWorkspace';
import type { AdminSubscriptionTarget } from '../AdminSubscriptionModal';
import { teamText } from './copy';
import { licencesFromOwner, type OwnerPlan, type Member, roleIcons, teamMembers, type TeamRole, teamRoles } from './team';

export type TeamSection = 'members' | 'statistics' | 'modules' | 'invite';

export function useCompanyTeam(lang: Language, pricingRefreshSignal: number, onUserUpdated?: (user: ApiUser) => void) {
  const { companyId = 0, active, displayName, refresh, user, hrEnabled = true } = useWorkspace();
  const t = teamText(lang);
  const ownerId = Number(active?.owner_user_id);
  const isOwner = ownerId === Number(user?.id);
  const plan = user?.companies?.find(item => Number(item.id) === companyId)?.plan;
  const isAdmin = user?.role?.name === 'superadmin' || user?.role?.name === 'master';
  const [adminTarget, setAdminTarget] = useState<AdminSubscriptionTarget | null>(null);
  const [section, setSection] = useState<TeamSection>('members');
  const [summary, setSummary] = useState<CompanyTeamLicences | null>(null);
  const [ownerPlan, setOwnerPlan] = useState<OwnerPlan | null>(null);
  const [licenceError, setLicenceError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const memberships = useApiList(api.companyMemberships.list, { per_page: 500, company_id: companyId });
  const invitations = useApiList(api.companyInvitations.list, { per_page: 500, company_id: companyId });
  const roles = useApiList(api.teamRoleOptions.list, { per_page: 100 });
  const complete = !memberships.loading && !memberships.error && memberships.items.length === memberships.total;
  const licences = summary ?? (ownerPlan && complete
    ? licencesFromOwner(companyId, ownerId, ownerPlan, memberships.items, Date.now()) : null);
  const members = useMemo(() => teamMembers(companyId, ownerId, memberships.items, invitations.items, Date.now()),
    [companyId, ownerId, memberships.items, invitations.items]);
  const roleOptions = teamRoles.filter(role => role !== 'company' && roles.items.some(row => row.name === role))
    .map(role => ({ value: role, label: t(role), icon: roleIcons[role] }));
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('driver');
  const [userSearch, setUserSearch] = useState('');
  const [candidates, setCandidates] = useState<Record<string, unknown>[]>([]);
  const [searching, setSearching] = useState(false);

  useFormRecovery({ module: 'companies', formKey: 'CompanyTeamView', recordKey: 'new',
    companyId, submitPaths: ['^/company-invitations$'] }, { email, role, userSearch }, recovered => {
    setEmail(previous => restoreFormValue(previous, recovered.email));
    const savedRole = teamRoles.find(key => key !== 'company' && key === recovered.role);
    if (savedRole) setRole(savedRole);
    setUserSearch(previous => restoreFormValue(previous, recovered.userSearch));
  }, { active: section === 'invite', scopeReady: !!companyId });

  useEffect(() => {
    let live = true;
    setLicenceError(false);
    setSummary(null);
    setOwnerPlan(null);
    if (!companyId || !ownerId) return;
    const load = async () => {
      try {
        const { data } = await api.companyMemberships.licences(companyId);
        if (Number(data?.company_id) !== companyId) throw new Error('Invalid company');
        if (live) setSummary(data);
      } catch (error) {
        if (!live) return;
        if (error instanceof ApiError && [401, 403].includes(error.status)) throw error;
        if (isOwner) {
          const { data, meta } = await api.subscriptions.mine();
          if (live) setOwnerPlan({
            subscription: data, unlimited: !!meta?.unlimited,
            plan: typeof plan === 'string' ? plan : undefined,
          });
        } else if (isAdmin) {
          const { data } = await api.companies.get(companyId);
          const owner = data.owner as { id: number; subscription?: UserSubscription };
          if (Number(owner?.id) !== ownerId) throw error;
          if (live) setOwnerPlan({ subscription: owner.subscription ?? null, unlimited: false, plan: String(data.plan ?? '') });
        } else {
          throw error;
        }
      }
    };
    void load().catch(() => { if (live) setLicenceError(true); });
    return () => { live = false; };
  }, [companyId, ownerId, plan, isOwner, isAdmin, pricingRefreshSignal, revision]);

  useEffect(() => {
    const search = userSearch.trim();
    setCandidates([]);
    setSearching(false);
    if (section !== 'invite' || search.length < 2) return;
    let live = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      api.companyInvitations.availableUsers({ search, limit: 10, company_id: companyId })
        .then(({ data }) => { if (live) setCandidates(data); })
        .catch(reason => { if (live) setError(reason.message); })
        .finally(() => { if (live) setSearching(false); });
    }, 250);
    return () => { live = false; window.clearTimeout(timer); };
  }, [section, userSearch, companyId]);

  const reload = () => {
    setRevision(value => value + 1);
    void memberships.refresh();
    void invitations.refresh();
    void roles.refresh();
  };

  const changeSection = (next: TeamSection) => {
    setSection(next);
    setError('');
    setCreated(false);
  };

  const openOwnerPlan = async () => {
    if (!isAdmin || busy) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.companies.get(companyId);
      const owner = data.owner as { id: number; subscription?: UserSubscription };
      if (Number(owner?.id) !== ownerId) throw new Error(t('unavailable'));
      setAdminTarget({ userId: ownerId, name: displayName, subscription: owner.subscription ?? null });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  const assign = async (member: Member | null, nextRole: string) => {
    if (busy || !active?.can_manage_team || (member && !member.canManage)) return false;
    const selected = roles.items.find(item => item.name === nextRole);
    if (!selected || !roleOptions.some(option => option.value === nextRole)) return false;
    setCreated(false);
    setError('');
    setBusy(true);
    try {
      const role_id = Number(selected.id);
      if (member) {
        await api.companyMemberships.update(member.databaseId, { role_id });
        await memberships.refresh();
        await refresh();
        if (onUserUpdated) onUserUpdated(await api.auth.me());
      } else {
        const address = email.trim();
        if (members.some(row => row.email.toLowerCase() === address.toLowerCase() && row.status !== 'expired')) {
          setError(t('duplicate'));
          return false;
        }
        await api.companyInvitations.create({ company_id: companyId, role_id, email: address });
        await invitations.refresh();
        setEmail('');
        setUserSearch('');
        setCreated(true);
        setSection('members');
      }
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    t, lang, section, changeSection, displayName, licences, reload, user, active, hrEnabled,
    licenceError: licenceError || (!!ownerPlan && !memberships.loading && !complete),
    isOwner, isAdmin, adminTarget, setAdminTarget, openOwnerPlan,
    members, roleOptions, assign, busy, created,
    error: error || roles.error, listError: memberships.error || invitations.error,
    loading: memberships.loading || invitations.loading,
    email, setEmail, userSearch, setUserSearch, role, setRole, searching, candidates,
  };
}

export type CompanyTeam = ReturnType<typeof useCompanyTeam>;
