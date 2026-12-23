import React, { useState } from 'react';
import {
  X,
  FolderOpen,
  FileArchive,
  Plug,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  Image as ImageIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DestinationType,
  DriveFolder,
  OutputFormat,
  PhotosAlbum,
  RemoteProfile,
  RemoteProtocol,
} from '../types';
import { isPhotosFormatSupported } from '../lib/firebaseAuth';

import type { Translation } from '../lib/i18n';

interface RemoteDrawerProps {
  t: Translation;
  destination: DestinationType;
  onSelectDestination: (dest: DestinationType) => void;
  localFolderName: string | null;
  folderApiSupported: boolean;
  onPickLocalFolder: () => void;
  remoteProfile: RemoteProfile;
  remotePassword: string;
  onChangeRemoteProfile: (patch: Partial<RemoteProfile>) => void;
  onChangeRemotePassword: (val: string) => void;
  driveUser: User | null;
  driveFolders: DriveFolder[];
  selectedDriveFolderId: string | null;
  onSelectDriveFolder: (id: string | null) => void;
  onDriveSignIn: () => void;
  photosAlbums: PhotosAlbum[];
  selectedPhotosAlbumId: string | null;
  onSelectPhotosAlbum: (id: string | null) => void;
  outputFormat: OutputFormat;
  onOpenFullDestinations: () => void;
  onCloseDrawer: () => void;
}

export const RemoteDrawer: React.FC<RemoteDrawerProps> = ({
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
  driveUser,
  driveFolders,
  selectedDriveFolderId,
  onSelectDriveFolder,
  onDriveSignIn,
  photosAlbums,
  selectedPhotosAlbumId,
  onSelectPhotosAlbum,
  outputFormat,
  onOpenFullDestinations,
  onCloseDrawer,
}) => {
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/remote/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...remoteProfile, password: remotePassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: data.error || 'Falha ao conectar.' });
      } else {
        setFeedback({ ok: true, msg: data.message || 'Conexão validada.' });
        onSelectDestination('remote');
      }
    } catch {
      setFeedback({ ok: false, msg: 'Erro de comunicação com o servidor.' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <aside className="w-[248px] shrink-0 bg-[#1d2025] border-r border-[#2d323a] flex flex-col min-h-0 overflow-hidden">
      {/* Exact NotepadLX FTP / SFTP drawer header */}
      <div className="h-[34px] shrink-0 px-3 flex items-center justify-between border-b border-[#2d323a]">
        <span className="text-[11.5px] font-semibold text-slate-200 tracking-wide">
          FTP / SFTP
        </span>
        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label={t.collapsePanel}
          className="text-slate-400 hover:text-white p-0.5 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Local quick switch */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onPickLocalFolder}
            disabled={!folderApiSupported}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[11px] font-medium border transition-colors disabled:opacity-40 ${
              destination === 'local-folder'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'bg-[#171a1e] border-[#383e47] text-slate-300 hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{localFolderName || t.folderShort}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectDestination('zip')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
              destination === 'zip'
                ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                : 'bg-[#171a1e] border-[#383e47] text-slate-300 hover:text-white'
            }`}
          >
            <FileArchive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ZIP</span>
          </button>
        </div>

        {/* Protocol + Port row mirroring NotepadLX */}
        <div className="pt-2 border-t border-[#2d323a] space-y-2.5">
          <div className="flex gap-2">
            <select
              value={remoteProfile.protocol}
              onChange={(e) => {
                const protocol = e.target.value as RemoteProtocol;
                onChangeRemoteProfile({
                  protocol,
                  port: protocol === 'sftp' ? '22' : '21',
                });
              }}
              aria-label={t.protocol}
              className="w-[82px] px-2 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] text-white focus:outline-none focus:border-[#00b8d4]"
            >
              <option value="sftp">SFTP</option>
              <option value="ftps">FTPS</option>
              <option value="ftp">FTP</option>
            </select>
            <input
              type="number"
              min={1}
              max={65535}
              value={remoteProfile.port}
              onChange={(e) => onChangeRemoteProfile({ port: e.target.value })}
              aria-label={t.portLabel}
              placeholder="22"
              className="w-[68px] px-2 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] font-mono tabular-nums text-white focus:outline-none focus:border-[#00b8d4]"
            />
          </div>

          <input
            type="text"
            value={remoteProfile.host}
            onChange={(e) => onChangeRemoteProfile({ host: e.target.value })}
            placeholder={t.hostPlaceholder}
            className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00b8d4]"
          />

          <input
            type="text"
            value={remoteProfile.username}
            onChange={(e) => onChangeRemoteProfile({ username: e.target.value })}
            placeholder={t.userPlaceholder}
            autoComplete="username"
            className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00b8d4]"
          />

          <input
            type="password"
            value={remotePassword}
            onChange={(e) => onChangeRemotePassword(e.target.value)}
            placeholder={t.passwordSessionPlaceholder}
            autoComplete="current-password"
            className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00b8d4]"
          />

          <input
            type="text"
            value={remoteProfile.remoteDir}
            onChange={(e) => onChangeRemoteProfile({ remoteDir: e.target.value })}
            placeholder="/"
            className="w-full px-2.5 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[12px] font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00b8d4]"
          />

          <p className="text-[10.5px] text-slate-400 leading-snug">
            {t.passwordNotice}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !remoteProfile.host.trim() || !remoteProfile.username.trim()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded text-[11.5px] font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              {testing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Plug className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{t.connect}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectDestination('remote')}
              className="py-1.5 px-2.5 rounded text-[11.5px] font-medium bg-[#171a1e] hover:bg-[#2a2f38] text-slate-200 border border-[#383e47] transition-colors whitespace-nowrap"
            >
              {t.useBtn}
            </button>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-1.5 text-[11px] leading-snug ${
                feedback.ok ? 'text-[#57d99b]' : 'text-[#f66151]'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>

        {/* Google Drive quick block */}
        <div className="pt-3 border-t border-[#2d323a] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-300 inline-flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#00b8d4]" aria-hidden="true" />
              Google Drive
            </span>
            <button
              type="button"
              onClick={onOpenFullDestinations}
              className="text-[10.5px] text-[#00b8d4] hover:text-[#4dd7ee]"
            >
              {t.openBtn}
            </button>
          </div>

          {!driveUser ? (
            <button
              type="button"
              onClick={onDriveSignIn}
              className="w-full py-1.5 px-2.5 rounded text-[11.5px] font-medium bg-[#171a1e] hover:bg-[#272c34] text-slate-200 border border-[#383e47] transition-colors"
            >
              {t.connectGoogleAccount}
            </button>
          ) : (
            <div className="space-y-1.5">
              <select
                value={selectedDriveFolderId ?? ''}
                onChange={(e) => {
                  onSelectDriveFolder(e.target.value || null);
                  onSelectDestination('drive');
                }}
                aria-label={t.driveFolderLabel}
                className="w-full px-2 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[11.5px] text-white focus:outline-none focus:border-[#00b8d4]"
              >
                <option value="">{t.driveRoot}</option>
                {driveFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onSelectDestination('drive')}
                className={`w-full py-1.5 rounded text-[11px] font-semibold border transition-colors ${
                  destination === 'drive'
                    ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                    : 'bg-[#171a1e] border-[#383e47] text-slate-300 hover:text-white'
                }`}
              >
                {destination === 'drive' ? t.driveActive : t.useGoogleDrive}
              </button>
            </div>
          )}
        </div>

        {/* Google Photos quick block */}
        <div className="pt-3 border-t border-[#2d323a] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-300 inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#00b8d4]" aria-hidden="true" />
              {t.destPhotosTitle}
            </span>
            <button
              type="button"
              onClick={onOpenFullDestinations}
              className="text-[10.5px] text-[#00b8d4] hover:text-[#4dd7ee]"
            >
              {t.openBtn}
            </button>
          </div>

          {!isPhotosFormatSupported(outputFormat) && (
            <p className="text-[10.5px] text-amber-300/90 leading-snug">
              {t.photosFormatWarning}
            </p>
          )}

          {!driveUser ? (
            <button
              type="button"
              onClick={onDriveSignIn}
              className="w-full py-1.5 px-2.5 rounded text-[11.5px] font-medium bg-[#171a1e] hover:bg-[#272c34] text-slate-200 border border-[#383e47] transition-colors"
            >
              {t.connectGoogleAccount}
            </button>
          ) : (
            <div className="space-y-1.5">
              <select
                value={selectedPhotosAlbumId ?? ''}
                onChange={(e) => {
                  onSelectPhotosAlbum(e.target.value || null);
                  onSelectDestination('photos');
                }}
                aria-label={t.photosAlbumLabel}
                className="w-full px-2 py-1.5 rounded bg-[#171a1e] border border-[#383e47] text-[11.5px] text-white focus:outline-none focus:border-[#00b8d4]"
              >
                <option value="">{t.photosLibraryRoot}</option>
                {photosAlbums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onSelectDestination('photos')}
                className={`w-full py-1.5 rounded text-[11px] font-semibold border transition-colors ${
                  destination === 'photos'
                    ? 'bg-[#00b8d4]/15 border-[#00b8d4]/50 text-[#4dd7ee]'
                    : 'bg-[#171a1e] border-[#383e47] text-slate-300 hover:text-white'
                }`}
              >
                {destination === 'photos' ? t.photosActive : t.useGooglePhotos}
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
