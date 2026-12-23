import React, { useState } from 'react';
import { Banknote, Building2, Crown, FileCheck2, Radio, RefreshCw, Truck, User, Users, Warehouse } from 'lucide-react';

import { Language, Role } from '../../types';
import { ui } from '../../i18n';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { api, ApiError } from '../../services/api';
import { GOOGLE_CLIENT_ID } from '../../lib/googleIdentity';
import { APPLE_CLIENT_ID } from '../../lib/appleIdentity';
import { GoogleSignInButton } from './GoogleSignInButton';
import { AppleSignInButton } from './AppleSignInButton';

type PendingSocialAuth = { provider: 'google' | 'apple'; token: string; email?: string; name?: string };
type QuickLoginOption = {
  key: string;
  role: Exclude<Role, null>;
  username: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

type LoginLabels = {
  logIn: string;
  password: string;
};

type LoginProcessProps = {
  lang: Language;
  labels: LoginLabels;
  onComplete: (role: Role, lang: Language) => void;
  onClose?: () => void;
  onGetStarted?: () => void;
};

export const LoginProcess = ({ lang, labels, onComplete, onClose, onGetStarted }: LoginProcessProps) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const roleOptions = [
    { id: 'superadmin' as const, label: u('login.superadmin', 'Superadmin'), icon: Crown },
    { id: 'user' as const, label: u('onboarding.customerTitle', "I'm a Customer"), icon: User },
    { id: 'driver' as const, label: u('onboarding.driverTitle', "I'm a Driver"), icon: Truck },
    { id: 'company' as const, label: u('login.logisticsCompany', 'Logistics Company'), icon: Building2 },
    { id: 'finance' as const, label: u('login.financeAdministration', 'Finance & Administration'), icon: Banknote },
    { id: 'warehouse' as const, label: u('login.warehouseCompany', 'Warehouse Company'), icon: Warehouse },
  ];
  const quickLoginOptions: QuickLoginOption[] = [
    { key: 'superadmin', role: 'superadmin', username: 'superadmin_demo', label: u('login.superadmin', 'Superadmin'), icon: Crown },
    { key: 'company-owner', role: 'company', username: 'company_demo', label: u('login.logisticsCompany', 'Logistics Company'), icon: Building2 },
    { key: 'warehouse-owner', role: 'company', username: 'warehouse_demo', label: u('login.warehouseCompany', 'Warehouse Company'), icon: Warehouse },
    { key: 'company-manager', role: 'manager', username: 'manager_demo', label: u('login.companyManager', 'Logistics Company Manager'), icon: Users },
    { key: 'warehouse-manager', role: 'manager', username: 'warehouse_manager_demo', label: u('login.warehouseManager', 'Warehouse Manager'), icon: Users },
    { key: 'customer', role: 'user', username: 'customer_demo', label: u('common.customer', 'Customer'), icon: User },
    { key: 'driver', role: 'driver', username: 'driver_demo', label: u('login.driverRole', 'Driver'), icon: Truck },
    { key: 'dispatcher', role: 'dispatcher', username: 'dispatcher_demo', label: u('login.dispatcher', 'Dispatcher'), icon: Radio },
    { key: 'customs-officer', role: 'customs_officer', username: 'customs_officer_demo', label: u('login.customsOfficer', 'Customs Agent'), icon: FileCheck2 },
    { key: 'finance', role: 'finance', username: 'finance_demo', label: u('login.financeAdministration', 'Finance & Administration'), icon: Banknote },
  ];
  const [loginData, setLoginData] = useState({
    username: '',
    password: '',
    role: null as Role,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [pendingSocialAuth, setPendingSocialAuth] = useState<PendingSocialAuth | null>(null);
  const [quickLoginKey, setQuickLoginKey] = useState<string | null>(null);

  const canProceed = pendingSocialAuth
    ? Boolean(loginData.role && loginData.role !== 'superadmin')
    : Boolean(loginData.username.trim() && loginData.password);

  const quickRoleLogin = async (option: QuickLoginOption) => {
    if (isSubmitting) return;
    setQuickLoginKey(option.key);
    setIsSubmitting(true);
    setLoginError('');
    try {
      const result = await api.auth.login(option.username, 'demo12345');
      const authenticatedRole = result.user.role?.name as Role;
      onComplete(authenticatedRole || option.role, lang);
    } catch (error) {
      setLoginError(error instanceof ApiError ? error.message : u('login.connectionError', 'Could not connect to the API.'));
    } finally {
      setIsSubmitting(false);
      setQuickLoginKey(null);
    }
  };

  const finishSocialRegistration = async () => {
    if (!pendingSocialAuth || !loginData.role || isSubmitting) return;
    setIsSubmitting(true);
    setLoginError('');
    try {
      const result = pendingSocialAuth.provider === 'google'
        ? await api.auth.google(pendingSocialAuth.token, loginData.role)
        : await api.auth.apple(pendingSocialAuth.token, pendingSocialAuth.name, loginData.role);
      if ('needs_registration' in result) return;
      const authenticatedRole = result.user.role?.name as Role;
      setPendingSocialAuth(null);
      onComplete(authenticatedRole || loginData.role, lang);
    } catch (error) {
      setLoginError(error instanceof ApiError ? error.message : u('login.connectionError', 'Could not connect to the API.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async () => {
    if (pendingSocialAuth) return finishSocialRegistration();
    if (!canProceed || isSubmitting) return;
    setIsSubmitting(true);
    setLoginError('');
    try {
      const result = await api.auth.login(loginData.username.trim(), loginData.password);
      const authenticatedRole = result.user.role?.name as Role;
      onComplete(authenticatedRole || loginData.role, lang);
    } catch (error) {
      setLoginError(error instanceof ApiError ? error.message : u('login.connectionError', 'Could not connect to the API.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelSocialRegistration = () => {
    setPendingSocialAuth(null);
    setLoginError('');
  };

  const handleGoogleCredential = async (idToken: string) => {
    setLoginError('');
    setIsSubmitting(true);
    try {
      const result = await api.auth.google(idToken);
      if ('needs_registration' in result) {
        setPendingSocialAuth({ provider: 'google', token: idToken, email: result.email, name: result.name });
        setLoginData((prev) => ({ ...prev, role: null }));
        return;
      }
      const authenticatedRole = result.user.role?.name as Role;
      onComplete(authenticatedRole || loginData.role, lang);
    } catch (error) {
      setLoginError(error instanceof ApiError ? error.message : u('login.socialSignInFailed', 'Sign-in was not completed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAppleCredential = async (identityToken: string, fullName?: string) => {
    setLoginError('');
    setIsSubmitting(true);
    try {
      const result = await api.auth.apple(identityToken, fullName);
      if ('needs_registration' in result) {
        setPendingSocialAuth({ provider: 'apple', token: identityToken, email: result.email, name: fullName || result.name });
        setLoginData((prev) => ({ ...prev, role: null }));
        return;
      }
      const authenticatedRole = result.user.role?.name as Role;
      onComplete(authenticatedRole || loginData.role, lang);
    } catch (error) {
      setLoginError(error instanceof ApiError ? error.message : u('login.socialSignInFailed', 'Sign-in was not completed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      title={u('login.welcomeBack', 'Welcome back')}
      subtitle={u('login.welcomeSubtitle', 'Sign in to pick up where you left off.')}
      icon={User}
      size="sm"
      fullscreen={false}
      onClose={() => onClose?.()}
      closeDisabled={isSubmitting}
      closeLabel={u('login.close', 'Close login')}
      footer={
        <div className="grid w-full grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={onGetStarted} disabled={isSubmitting}>
            {u('login.createAccount', 'Create account')}
          </Button>
          <Button type="submit" form="login-form" disabled={!canProceed || isSubmitting}>
            {isSubmitting
              ? u('login.signingIn', 'Signing in...')
              : pendingSocialAuth
                ? u('login.finishSignup', 'Finish sign-up')
                : labels.logIn}
          </Button>
        </div>
      }
    >
      <form
        id="login-form"
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void handleLogin();
        }}
      >
        {loginError && <Notice tone="bad">{loginError}</Notice>}

        {pendingSocialAuth ? (
          <>
            <Notice static>
              {u('login.socialFinishSignup', 'Choose a role below to finish creating your account.')}{' '}
              <button type="button" onClick={cancelSocialRegistration} disabled={isSubmitting} className="font-bold text-primary hover:underline">
                {u('login.cancel', 'Cancel')}
              </button>
            </Notice>
            <div className="grid grid-cols-2 gap-2">
              {roleOptions.filter((option) => option.id !== 'superadmin' && option.id !== 'warehouse').map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  type="button"
                  variant={loginData.role === id ? 'primary' : 'outline'}
                  aria-pressed={loginData.role === id}
                  disabled={isSubmitting}
                  onClick={() => setLoginData((prev) => ({ ...prev, role: id }))}
                  className="min-h-12 justify-start gap-2 whitespace-normal text-left"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <>
            <label>
              <Label>{u('login.emailOrUsername', 'Email or username')}</Label>
              <TextField
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={loginData.username}
                onChange={(event) => setLoginData((prev) => ({ ...prev, username: event.target.value }))}
              />
            </label>
            <label>
              <Label>{labels.password}</Label>
              <TextField
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                value={loginData.password}
                onChange={(event) => setLoginData((prev) => ({ ...prev, password: event.target.value }))}
              />
            </label>

            {(GOOGLE_CLIENT_ID || APPLE_CLIENT_ID) && (
              <>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  {u('login.or', 'or')}
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>
                {GOOGLE_CLIENT_ID && (
                  <GoogleSignInButton onCredential={handleGoogleCredential} label={u('login.continueWithGoogle', 'Continue with Google')} lang={lang} />
                )}
                {APPLE_CLIENT_ID && (
                  <AppleSignInButton onCredential={handleAppleCredential} label={u('login.continueWithApple', 'Continue with Apple')} />
                )}
              </>
            )}

            <details>
              <summary className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-primary">
                {u('login.quickLogin', 'Quick login')}
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {quickLoginOptions.map((option) => (
                  <Button
                    key={option.key}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => void quickRoleLogin(option)}
                    className="min-h-10 justify-start gap-2 whitespace-normal text-left"
                  >
                    {quickLoginKey === option.key
                      ? <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
                      : <option.icon className="h-4 w-4 shrink-0" />}
                    {option.label}
                  </Button>
                ))}
              </div>
            </details>
          </>
        )}
      </form>
    </Dialog>
  );
};
