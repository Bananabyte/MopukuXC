import React, { useState } from 'react';
import {
  FolderOpen,
  FileArchive,
  Server,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  LogOut,
  RefreshCw,
  Image as ImageIcon,
  ChevronDown,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import type {
  DestinationType,
  DriveFolder,
  GoogleAccountInfo,
  OutputFormat,
  PhotosAlbum,
  RemoteProfile,
  RemoteProtocol,
} from '../types';
import { isPhotosFormatSupported } from '../lib/firebaseAuth';
import { GoogleSetupWizard } from './GoogleSetupWizard';
import firebaseConfig from '../../firebase-applet-config.json';

import type { Translation } from '../lib/i18n';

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
  // Google Account / Drive
  customGoogleClientId: string;
  useCustomGoogleAuth: boolean;
  onSaveAndConnectCustomGoogle: (clientId: string) => void;
  onRemoveCustomGoogleClientId: () => void;
  onSelectGoogleAuthMode: (useCustom: boolean) => void;
  driveUser: GoogleAccountInfo | null;
  driveFolders: DriveFolder[];
  selectedDriveFolderId: string | null;
  isDriveLoading: boolean;
  isLoggingInDrive: boolean;
  driveError: string | null;
  onDriveSignIn: () => void;
  onDriveSignOut: () => void;
  onRefreshDriveFolders: () => void;
  onSelectDriveFolder: (folderId: string | null) => void;
  onCreateDriveFolder: (name: string) => Promise<void>;
  // Google Photos
  outputFormat: OutputFormat;
  photosAlbums: PhotosAlbum[];
  selectedPhotosAlbumId: string | null;
  isPhotosLoading: boolean;
  photosError: string | null;
  photosForbidden: boolean;
  onRefreshPhotosAlbums: () => void;
  onSelectPhotosAlbum: (albumId: string | null) => void;
  onCreatePhotosAlbum: (title: string) => Promise<void>;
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
  customGoogleClientId,
  useCustomGoogleAuth,
  onSaveAndConnectCustomGoogle,
  onRemoveCustomGoogleClientId,
  onSelectGoogleAuthMode,
  driveUser,
  driveFolders,
  selectedDriveFolderId,
  isDriveLoading,
  isLoggingInDrive,
  driveError,
  onDriveSignIn,
  onDriveSignOut,
  onRefreshDriveFolders,
  onSelectDriveFolder,
  onCreateDriveFolder,
  outputFormat,
  photosAlbums,
  selectedPhotosAlbumId,
  isPhotosLoading,
  photosError,
  photosForbidden,
  onRefreshPhotosAlbums,
  onSelectPhotosAlbum,
  onCreatePhotosAlbum,
}) => {
  const [testingRemote, setTestingRemote] = useState(false);
  const [remoteFeedback, setRemoteFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [newFolderName, setNewFolderName] = useState('FrameLX Exports');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newAlbumTitle, setNewAlbumTitle] = useState('MopukuXC Exports');
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);
  const showGuide = guideOpen || photosForbidden;
  const photosFormatOk = isPhotosFormatSupported(outputFormat);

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

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      await onCreateDriveFolder(newFolderName.trim());
      setNewFolderName('');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbumTitle.trim()) return;
    setCreatingAlbum(true);
    try {
      await onCreatePhotosAlbum(newAlbumTitle.trim());
      setNewAlbumTitle('');
    } finally {
      setCreatingAlbum(false);
    }
  };

  const renderGoogleIcon = () => (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      style={{ display: 'block' }}
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );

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

        {/* Guided User-Owned Google Cloud Setup */}
        <GoogleSetupWizard
          t={t}
          savedClientId={customGoogleClientId}
          useCustomAuth={useCustomGoogleAuth}
          isLoggingIn={isLoggingInDrive}
          onSaveAndConnect={onSaveAndConnectCustomGoogle}
          onRemoveClientId={onRemoveCustomGoogleClientId}
          onSelectMode={onSelectGoogleAuthMode}
        />

        {/* 3. Google Drive */}
        <section
          className={`rounded-xl border p-6 transition-colors ${
            destination === 'drive'
              ? 'bg-[#1b1e24] border-[#00b8d4]/60'
              : 'bg-[#1b1e24] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
                <HardDrive className="w-5 h-5 text-[#62a0ea]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">{t.destDriveTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  {t.destDriveDesc}
                </p>
              </div>
            </div>

            {driveUser && (
              <button
                type="button"
                onClick={() => onSelectDestination('drive')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  destination === 'drive'
                    ? 'bg-[#00b8d4] text-[#0b121a]'
                    : 'bg-[#232730] hover:bg-[#2c313d] text-slate-200 border border-white/[0.1]'
                }`}
              >
                {destination === 'drive' ? t.destActiveBadge : t.useGoogleDrive}
              </button>
            )}
          </div>

          {!driveUser ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                {t.destDriveSignInHint}
              </p>

              <button
                type="button"
                onClick={onDriveSignIn}
                disabled={isLoggingInDrive}
                className="gsi-material-button shrink-0"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    {renderGoogleIcon()}
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingInDrive ? 'Conectando…' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-white/[0.06]">
                <div className="text-xs text-slate-300">
                  {t.connectedAs}{' '}
                  <span className="text-white font-medium">
                    {driveUser.email || driveUser.displayName}
                  </span>
                  <span className="ml-2 text-[10.5px] text-slate-400">
                    ({driveUser.mode === 'custom' ? t.byoUsingOwnAccount : t.byoUsingDefaultAccount})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRefreshDriveFolders}
                    disabled={isDriveLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isDriveLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{t.refreshFolders}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDriveSignOut}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.disconnect}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="drive-folder-select" className="block text-xs text-slate-400 mb-1">
                    {t.driveFolderLabel}
                  </label>
                  <select
                    id="drive-folder-select"
                    value={selectedDriveFolderId ?? ''}
                    onChange={(e) => onSelectDriveFolder(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#3584e4]"
                  >
                    <option value="">{t.driveRoot}</option>
                    {driveFolders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleCreateFolder} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder={t.newDriveFolderPlaceholder}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#3584e4]"
                  />
                  <button
                    type="submit"
                    disabled={creatingFolder || !newFolderName.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-white border border-white/[0.1] disabled:opacity-45 whitespace-nowrap"
                  >
                    {creatingFolder ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{t.createFolder}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {driveError && (
            <div className="mt-4 flex items-center gap-2 text-xs text-[#f66151]">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{driveError}</span>
            </div>
          )}
        </section>

        {/* 4. Google Photos */}
        <section
          className={`rounded-xl border p-6 transition-colors ${
            destination === 'photos'
              ? 'bg-[#1b1e24] border-[#00b8d4]/60'
              : 'bg-[#1b1e24] border-white/[0.08]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5 text-[#00b8d4]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">{t.destPhotosTitle}</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  {t.destPhotosDesc}
                </p>
              </div>
            </div>

            {driveUser && (
              <button
                type="button"
                onClick={() => onSelectDestination('photos')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  destination === 'photos'
                    ? 'bg-[#00b8d4] text-[#0b121a]'
                    : 'bg-[#232730] hover:bg-[#2c313d] text-slate-200 border border-white/[0.1]'
                }`}
              >
                {destination === 'photos' ? t.destActiveBadge : t.useGooglePhotos}
              </button>
            )}
          </div>

          {!photosFormatOk && (
            <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
              <span className="leading-relaxed">{t.photosFormatWarning}</span>
            </div>
          )}

          {!driveUser ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                {t.destPhotosSignInHint}
              </p>

              <button
                type="button"
                onClick={onDriveSignIn}
                disabled={isLoggingInDrive}
                className="gsi-material-button shrink-0"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    {renderGoogleIcon()}
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingInDrive ? 'Conectando…' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-white/[0.06]">
                <div className="text-xs text-slate-300">
                  {t.connectedAs}{' '}
                  <span className="text-white font-medium">
                    {driveUser.email || driveUser.displayName}
                  </span>
                  <span className="ml-2 text-[10.5px] text-slate-400">
                    ({driveUser.mode === 'custom' ? t.byoUsingOwnAccount : t.byoUsingDefaultAccount})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRefreshPhotosAlbums}
                    disabled={isPhotosLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isPhotosLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{t.refreshAlbums}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDriveSignIn}
                    disabled={isLoggingInDrive}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-200 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.reconnectGoogle}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDriveSignOut}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.disconnect}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="photos-album-select" className="block text-xs text-slate-400 mb-1">
                    {t.photosAlbumLabel}
                  </label>
                  <select
                    id="photos-album-select"
                    value={selectedPhotosAlbumId ?? ''}
                    onChange={(e) => onSelectPhotosAlbum(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00b8d4]"
                  >
                    <option value="">{t.photosLibraryRoot}</option>
                    {photosAlbums.map((album) => (
                      <option key={album.id} value={album.id}>
                        {album.title}
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleCreateAlbum} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newAlbumTitle}
                    onChange={(e) => setNewAlbumTitle(e.target.value)}
                    placeholder={t.newPhotosAlbumPlaceholder}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#00b8d4]"
                  />
                  <button
                    type="submit"
                    disabled={creatingAlbum || !newAlbumTitle.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-white border border-white/[0.1] disabled:opacity-45 whitespace-nowrap"
                  >
                    {creatingAlbum ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{t.createAlbum}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {photosError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f66151]/30 bg-[#f66151]/10 px-3.5 py-2.5 text-xs text-[#ff9f9b]">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{photosError}</span>
              </div>
              {photosForbidden && driveUser && (
                <button
                  type="button"
                  onClick={onDriveSignIn}
                  disabled={isLoggingInDrive}
                  className="px-2.5 py-1 rounded bg-[#f66151]/20 hover:bg-[#f66151]/30 text-white font-medium whitespace-nowrap"
                >
                  {t.reconnectGoogle}
                </button>
              )}
            </div>
          )}

          {/* Collapsible activation & access guide */}
          <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#14161b] overflow-hidden">
            <button
              type="button"
              onClick={() => setGuideOpen((prev) => !prev)}
              aria-expanded={showGuide}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors"
            >
              <span className="text-xs font-semibold text-slate-100">
                {t.photosSetupGuideTitle}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                  showGuide ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showGuide && (
              <div className="px-4 pb-4 pt-1 border-t border-white/[0.06] space-y-3 text-xs text-slate-300 leading-relaxed">
                <p className="text-slate-400">{t.photosSetupGuideIntro}</p>

                <ol className="list-decimal list-inside space-y-2 text-slate-200">
                  <li>{t.photosSetupStep1}</li>
                  <li>{t.photosSetupStep2}</li>
                  <li>{t.photosSetupStep3}</li>
                  <li>{t.photosSetupStep4}</li>
                  <li>{t.photosSetupStep5}</li>
                </ol>

                <p className="text-[11px] text-slate-400 border-l-2 border-[#00b8d4]/60 pl-3">
                  {t.photosSetupNoteAlbums}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <code className="px-2 py-1 rounded bg-[#0f1115] border border-white/[0.08] text-[10.5px] font-mono text-[#4dd7ee] select-all">
                    https://www.googleapis.com/auth/photoslibrary.appendonly
                  </code>
                  <code className="px-2 py-1 rounded bg-[#0f1115] border border-white/[0.08] text-[10.5px] font-mono text-[#4dd7ee] select-all">
                    https://www.googleapis.com/auth/photoslibrary.readonly.appcreateddata
                  </code>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <a
                    href={
                      useCustomGoogleAuth
                        ? 'https://console.cloud.google.com/apis/library/photoslibrary.googleapis.com'
                        : `https://console.cloud.google.com/apis/library/photoslibrary.googleapis.com?project=${encodeURIComponent(firebaseConfig.projectId)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
                  >
                    <span>
                      {useCustomGoogleAuth
                        ? 'Photos Library API · Google Cloud Console'
                        : `Photos Library API · ${firebaseConfig.projectId}`}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  {!useCustomGoogleAuth && (
                    <span className="text-[11px] font-mono text-slate-400">
                      #{firebaseConfig.messagingSenderId}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
