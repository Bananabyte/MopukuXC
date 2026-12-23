import React, { useState } from 'react';
import {
  FolderOpen,
  FileArchive,
  Server,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type {
  DestinationType,
  KoofrProfile,
  RemoteProfile,
  RemoteProtocol,
} from '../types';
import type { Translation } from '../lib/i18n';
import { KoofrCard } from './KoofrCard';

interface DestinationsViewProps {
  t: Translation;
  destination: DestinationType;
  onSelectDestination: (dest: DestinationType) => void;
  // Local Folder
  localFolderName: string | null;
  folderApiSupported: boolean;
  onPickLocalFolder: () => void;
  // Remote FTP/SFTP
  remoteProfile: RemoteProfile;
  remotePassword: string;
  onChangeRemoteProfile: (patch: Partial<RemoteProfile>) => void;
  onChangeRemotePassword: (val: string) => void;
  // Koofr WebDAV
  koofrProfile: KoofrProfile;
  koofrAppPassword: string;
  onChangeKoofrProfile: (patch: Partial<KoofrProfile>) => void;
  onChangeKoofrAppPassword: (val: string) => void;
}

export const DestinationsView: React.FC<DestinationsViewProps> = ({
  t,
  destination,
  onSelectDestination,
  localFolderName,
  folderApiSupported,
  onPickLocalFolder,
  remoteProfile,
  remotePassword,
  onChangeRemoteProfile,
  onChangeRemotePassword,
  koofrProfile,
  koofrAppPassword,
  onChangeKoofrProfile,
  onChangeKoofrAppPassword,
}) => {
  const [testingRemote, setTestingRemote] = useState(false);
  const [remoteFeedback, setRemoteFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const handleTestRemote = async () => {
    setTestingRemote(true);
    setRemoteFeedback(null);
    try {
      const res = await fetch('/api/remote/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...remoteProfile,
          password: remotePassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRemoteFeedback({
          ok: false,
          message: data.error || 'Falha ao testar conexão remota.',
        });
      } else {
        setRemoteFeedback({
          ok: true,
          message: data.message || 'Conexão validada com sucesso.',
        });
      }
    } catch {
      setRemoteFeedback({
        ok: false,
        message: 'Não foi possível contactar o servidor para testar a conexão.',
      });
    } finally {
      setTestingRemote(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#22262d] p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-5 border-b border-white/[0.08]">
          <h1 className="text-2xl font-semibold text-white tracking-tight">{t.destTitle}</h1>
          <p className="text-sm text-slate-400 mt-1">
            {t.destSubtitle}
          </p>
        </div>

        {/* 1. Local Folder / ZIP */}
        <section
          className={`rounded-xl border p-6 transition-colors ${
            destination === 'local-folder' || destination === 'zip'
              ? 'bg-[#1b1e24] border-[#00b8d4]/60'
              : 'bg-[#1b1e24] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
                <FolderOpen className="w-5 h-5 text-[#62a0ea]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">{t.destLocalTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  {t.destLocalDesc}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPickLocalFolder}
              disabled={!folderApiSupported}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                destination === 'local-folder'
                  ? 'bg-[#00b8d4] text-[#0b121a]'
                  : 'bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1]'
              }`}
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              <span>
                {localFolderName ? `${t.destFolderPrefix}: ${localFolderName}` : t.destChooseFolder}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDestination('zip')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                destination === 'zip'
                  ? 'bg-[#00b8d4] text-[#0b121a]'
                  : 'bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1]'
              }`}
            >
              <FileArchive className="w-4 h-4" aria-hidden="true" />
              <span>{t.destUseZip}</span>
            </button>

            {destination === 'local-folder' && localFolderName && (
              <span className="text-xs text-[#57d99b] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t.destActiveBadge}
              </span>
            )}
            {destination === 'zip' && (
              <span className="text-xs text-[#57d99b] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t.destActiveBadge}
              </span>
            )}
          </div>

          {!folderApiSupported && (
            <p className="mt-3 text-xs text-slate-400">
              {t.destNoFolderApi}
            </p>
          )}
        </section>

        {/* 2. Remote FTP / FTPS / SFTP */}
        <section
          className={`rounded-xl border p-6 transition-colors ${
            destination === 'remote'
              ? 'bg-[#1b1e24] border-[#00b8d4]/60'
              : 'bg-[#1b1e24] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
                <Server className="w-5 h-5 text-[#62a0ea]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">{t.destRemoteTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  {t.destRemoteDesc}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectDestination('remote')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                destination === 'remote'
                  ? 'bg-[#00b8d4] text-[#0b121a]'
                  : 'bg-[#232730] hover:bg-[#2c313d] text-slate-200 border border-white/[0.1]'
              }`}
            >
              {destination === 'remote' ? t.destActiveBadge : t.destUseThis}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="remote-proto" className="block text-xs text-slate-400 mb-1">
                {t.protocol}
              </label>
              <select
                id="remote-proto"
                value={remoteProfile.protocol}
                onChange={(e) => {
                  const protocol = e.target.value as RemoteProtocol;
                  onChangeRemoteProfile({
                    protocol,
                    port: protocol === 'sftp' ? '22' : '21',
                  });
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00b8d4]"
              >
                <option value="sftp">SFTP</option>
                <option value="ftps">FTPS</option>
                <option value="ftp">FTP</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="remote-host" className="block text-xs text-slate-400 mb-1">
                {t.hostLabel}
              </label>
              <input
                id="remote-host"
                type="text"
                value={remoteProfile.host}
                placeholder="arquivos.exemplo.com"
                onChange={(e) => onChangeRemoteProfile({ host: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="remote-port" className="block text-xs text-slate-400 mb-1">
                {t.portLabel}
              </label>
              <input
                id="remote-port"
                type="number"
                min={1}
                max={65535}
                value={remoteProfile.port}
                onChange={(e) => onChangeRemoteProfile({ port: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#00b8d4]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="remote-user" className="block text-xs text-slate-400 mb-1">
                {t.userLabel}
              </label>
              <input
                id="remote-user"
                type="text"
                value={remoteProfile.username}
                placeholder="deploy"
                autoComplete="username"
                onChange={(e) => onChangeRemoteProfile({ username: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="remote-pass" className="block text-xs text-slate-400 mb-1">
                {t.passwordLabel}
              </label>
              <input
                id="remote-pass"
                type="password"
                value={remotePassword}
                autoComplete="current-password"
                placeholder="••••••••"
                onChange={(e) => onChangeRemotePassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="remote-dir" className="block text-xs text-slate-400 mb-1">
                {t.remoteDirLabel}
              </label>
              <input
                id="remote-dir"
                type="text"
                value={remoteProfile.remoteDir}
                placeholder="/public_html/imagens"
                onChange={(e) => onChangeRemoteProfile({ remoteDir: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTestRemote}
              disabled={testingRemote || !remoteProfile.host.trim() || !remoteProfile.username.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {testingRemote ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{t.testing}</span>
                </>
              ) : (
                <span>{t.testConnection}</span>
              )}
            </button>

            {remoteFeedback && (
              <span
                className={`text-xs inline-flex items-center gap-1.5 ${
                  remoteFeedback.ok ? 'text-[#57d99b]' : 'text-[#f66151]'
                }`}
              >
                {remoteFeedback.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{remoteFeedback.message}</span>
              </span>
            )}
          </div>
        </section>

        {/* 3. Koofr (WebDAV) */}
        <KoofrCard
          t={t}
          isActive={destination === 'koofr'}
          onUseKoofr={() => onSelectDestination('koofr')}
          profile={koofrProfile}
          appPassword={koofrAppPassword}
          onChangeProfile={onChangeKoofrProfile}
          onChangeAppPassword={onChangeKoofrAppPassword}
        />
      </div>
    </div>
  );
};
