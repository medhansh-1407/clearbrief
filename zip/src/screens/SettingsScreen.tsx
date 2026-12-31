import { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import type { ProjectBrief, UserProfile } from '../types';
import { downloadJsonFile } from '../utils/crypto';

interface SettingsScreenProps {
  profile: UserProfile;
  projects: ProjectBrief[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSaveProfile: (updated: UserProfile) => Promise<void>;
  onOpenTeam: () => void;
  onLeaveTeam: () => void;
  onDeleteAccount: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function SettingsScreen({
  profile,
  projects,
  theme,
  onToggleTheme,
  onSaveProfile,
  onOpenTeam,
  onLeaveTeam,
  onDeleteAccount,
  onToast,
}: SettingsScreenProps) {
  const [name, setName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email);
  const [company, setCompany] = useState(profile.company);
  const [newPassword, setNewPassword] = useState('');
  const [preset, setPreset] = useState(profile.defaultPreset);
  const [autoLock, setAutoLock] = useState(profile.autoLockTimer);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.displayName);
    setEmail(profile.email);
    setCompany(profile.company);
    setPreset(profile.defaultPreset);
    setAutoLock(profile.autoLockTimer);
  }, [profile]);

  const handleSaveChanges = async () => {
    setSaving(true);
    try {
      await onSaveProfile({
        ...profile,
        displayName: name.trim() || profile.displayName,
        email: email.trim() || profile.email,
        company: company.trim(),
        theme,
        defaultPreset: preset,
        autoLockTimer: autoLock,
      });
      setNewPassword('');
      onToast('Account settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = () => {
    downloadJsonFile('clearbrief-workspace-export.json', {
      exportedAt: new Date().toISOString(),
      account: {
        name,
        email,
        company,
        defaultPreset: preset,
        autoLockTimer: autoLock,
      },
      projects,
    });
    onToast('Downloaded workspace export (.json).');
  };

  return (
    <main className="flex-1 p-5 md:p-8 max-w-4xl mx-auto w-full flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface">
          Settings
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage your account, team membership, clarification defaults, and data exports.
        </p>
      </header>

      {/* 1. Account Settings */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5">
        <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Account Settings
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              Name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              Email
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              Company
            </span>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              New Password
            </span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••••••"
              className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveChanges}
            className="px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </section>

      {/* 2. Team Settings */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            Team Settings
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Current role:{' '}
            <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              Admin
            </strong>{' '}
            · {company || 'Northstar Digital Studio'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenTeam}
            className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
          >
            View team members
          </button>
          <button
            type="button"
            onClick={onLeaveTeam}
            className="px-4 py-2 rounded-lg border border-light-error dark:border-dark-error text-light-error dark:text-dark-error text-xs font-semibold hover:bg-light-error-container dark:hover:bg-dark-error-container transition-colors"
          >
            Leave team
          </button>
        </div>
      </section>

      {/* 3. Preferences */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5">
        <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Preferences
        </h2>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Dark / Light Mode
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Switch workspace appearance polarity.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? 'Dark mode' : 'Light mode'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Default term presets
              </span>
              <select
                value={preset}
                onChange={(e) => {
                  setPreset(e.target.value);
                  onToast('Default term preset updated.');
                }}
                className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              >
                <option>Agency Standard (ASAP, modern, simple, fast)</option>
                <option>Product Sprint (ASAP, mobile, MVP)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Auto-lock timer
              </span>
              <select
                value={autoLock}
                onChange={(e) => {
                  setAutoLock(e.target.value);
                  onToast('Auto-lock timer updated.');
                }}
                className="px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              >
                <option>48 hours after client approval</option>
                <option>7 days after draft sent</option>
                <option>Manual lock only</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* 4. Export Data & Danger Zone */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Export Data
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download My Data</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-light-error text-light-on-error text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmDelete(false);
                  await onDeleteAccount();
                }}
                className="px-3.5 py-2 rounded-lg bg-light-error text-light-on-error text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5. Help & Support */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Help &amp; Support
        </h2>
        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => onToast('FAQ: Vague terms are highlighted automatically in Brief Studio.')}
            className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
          >
            FAQ links
          </button>
          <button
            type="button"
            onClick={() => onToast('Support email: support@clearbrief.app')}
            className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
          >
            Contact support
          </button>
          <button
            type="button"
            onClick={() => onToast('Bug report form queued — include your SHA-256 receipt ID if relevant.')}
            className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
          >
            Report bug
          </button>
        </div>
      </section>
    </main>
  );
}
