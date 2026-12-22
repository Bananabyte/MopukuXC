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
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { DestinationType, DriveFolder, RemoteProfile, RemoteProtocol } from '../types';

interface DestinationsViewProps {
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
  // Google Drive
  driveUser: User | null;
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
}

export const DestinationsView: React.FC<DestinationsViewProps> = ({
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
  isDriveLoading,
  isLoggingInDrive,
  driveError,
  onDriveSignIn,
  onDriveSignOut,
  onRefreshDriveFolders,
  onSelectDriveFolder,
  onCreateDriveFolder,
}) => {
  const [testingRemote, setTestingRemote] = useState(false);
  const [remoteFeedback, setRemoteFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [newFolderName, setNewFolderName] = useState('FrameLX Exports');
  const [creatingFolder, setCreatingFolder] = useState(false);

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

  return (
    <div className="flex-1 overflow-y-auto bg-[#22262d] p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-5 border-b border-white/[0.08]">
          <h1 className="text-2xl font-semibold text-white tracking-tight">Destinos de exportação</h1>
          <p className="text-sm text-slate-400 mt-1">
            Escolha onde as imagens processadas em lote serão salvas automaticamente.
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
                <h2 className="text-base font-semibold text-white">Pasta local ou pacote ZIP</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Salve diretamente no disco (Chrome/Chromium no Ubuntu/Debian) ou gere um arquivo
                  ZIP pronto para download.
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
                {localFolderName ? `Pasta: ${localFolderName}` : 'Escolher pasta de destino'}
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
              <span>Usar pacote ZIP</span>
            </button>

            {destination === 'local-folder' && localFolderName && (
              <span className="text-xs text-[#57d99b] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Ativo
              </span>
            )}
            {destination === 'zip' && (
              <span className="text-xs text-[#57d99b] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Ativo
              </span>
            )}
          </div>

          {!folderApiSupported && (
            <p className="mt-3 text-xs text-slate-400">
              Este navegador ou janela não permite gravação direta em pasta local; use o modo
              pacote ZIP ou baixe o script Linux na aba Linux CLI.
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
                <h2 className="text-base font-semibold text-white">Servidor remoto (SFTP / FTP / FTPS)</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Envie automaticamente o lote processado para servidores públicos. A senha fica
                  apenas em memória nesta sessão e nunca é salva no navegador.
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
              {destination === 'remote' ? 'Destino ativo' : 'Usar este destino'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="remote-proto" className="block text-xs text-slate-400 mb-1">
                Protocolo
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
                Host ou domínio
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
                Porta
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
                Usuário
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
                Senha (sessão atual)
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
                Pasta remota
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
                  <span>Testando…</span>
                </>
              ) : (
                <span>Testar conexão</span>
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
                <h2 className="text-base font-semibold text-white">Google Drive</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Conecte sua conta Google para escolher ou criar uma pasta e enviar cada imagem
                  processada diretamente para a nuvem.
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
                {destination === 'drive' ? 'Destino ativo' : 'Usar Google Drive'}
              </button>
            )}
          </div>

          {!driveUser ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                Ao conectar, o FrameLX poderá listar suas pastas do Drive e criar novos arquivos de
                imagem com sua permissão.
              </p>

              <button
                type="button"
                onClick={onDriveSignIn}
                disabled={isLoggingInDrive}
                className="gsi-material-button shrink-0"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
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
                  Conectado como{' '}
                  <span className="text-white font-medium">
                    {driveUser.email || driveUser.displayName}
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
                    <span>Atualizar pastas</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDriveSignOut}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Desconectar</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="drive-folder-select" className="block text-xs text-slate-400 mb-1">
                    Pasta de destino no Drive
                  </label>
                  <select
                    id="drive-folder-select"
                    value={selectedDriveFolderId ?? ''}
                    onChange={(e) => onSelectDriveFolder(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-[#14161b] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#3584e4]"
                  >
                    <option value="">Raiz do Meu Drive</option>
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
                    placeholder="Nova pasta no Drive…"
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
                    <span>Criar pasta</span>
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
      </div>
    </div>
  );
};
