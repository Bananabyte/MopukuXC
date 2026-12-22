import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, Terminal } from 'lucide-react';
import type { ProcessingSettings, RemoteProfile } from '../types';
import { generateDesktopEntry, generateLinuxBatchScript } from '../lib/linuxScript';

interface LinuxCliViewProps {
  settings: ProcessingSettings;
  remoteProfile: RemoteProfile;
}

export const LinuxCliView: React.FC<LinuxCliViewProps> = ({ settings, remoteProfile }) => {
  const [includeRemote, setIncludeRemote] = useState(Boolean(remoteProfile.host.trim()));
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedDesktop, setCopiedDesktop] = useState(false);

  const scriptContent = useMemo(
    () => generateLinuxBatchScript(settings, remoteProfile, includeRemote),
    [settings, remoteProfile, includeRemote]
  );

  const desktopEntry = useMemo(() => generateDesktopEntry(), []);

  const downloadTextFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async (text: string, which: 'script' | 'desktop') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'script') {
        setCopiedScript(true);
        setTimeout(() => setCopiedScript(false), 1800);
      } else {
        setCopiedDesktop(true);
        setTimeout(() => setCopiedDesktop(false), 1800);
      }
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#22262d] p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="pb-5 border-b border-white/[0.08]">
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Integração para Ubuntu e Debian
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Script Bash gerado com suas configurações atuais de corte, formato, qualidade e destino
            para execução nativa no terminal ou via menu de aplicativos Linux.
          </p>
        </div>

        {/* Install command */}
        <section className="rounded-xl bg-[#1b1e24] border border-white/[0.08] p-5">
          <div className="flex items-center gap-2 mb-2">
            <Terminal className="w-4 h-4 text-[#62a0ea]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">01. Instalar dependências</h2>
          </div>
          <pre className="p-3.5 rounded-lg bg-[#111318] border border-white/[0.06] text-xs font-mono text-slate-200 overflow-x-auto">
            sudo apt update && sudo apt install -y imagemagick libheif-examples libjxl-tools lftp
          </pre>
        </section>

        {/* Generated Bash Script */}
        <section className="rounded-xl bg-[#1b1e24] border border-white/[0.08] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">02. Script framelx-batch.sh</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Atualizado automaticamente quando você altera proporção, qualidade ou tamanho.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-300 mr-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeRemote}
                  onChange={(e) => setIncludeRemote(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#00b8d4]"
                />
                <span>Incluir envio remoto</span>
              </label>

              <button
                type="button"
                onClick={() => handleCopy(scriptContent, 'script')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1] whitespace-nowrap"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2ec27e]" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => downloadTextFile(scriptContent, 'framelx-batch.sh')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Baixar .sh</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-[#111318] border border-white/[0.06] text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {scriptContent}
          </pre>

          <p className="mt-3 text-xs text-slate-400">
            Para executar:{' '}
            <code className="font-mono text-slate-200">
              chmod +x framelx-batch.sh && ./framelx-batch.sh ~/Imagens/entrada ~/Imagens/saida
            </code>
          </p>
        </section>

        {/* Desktop Entry */}
        <section className="rounded-xl bg-[#1b1e24] border border-white/[0.08] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">03. Atalho de menu (.desktop)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Salve em <code className="font-mono">~/.local/share/applications/framelx.desktop</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(desktopEntry, 'desktop')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1] whitespace-nowrap"
              >
                {copiedDesktop ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2ec27e]" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(desktopEntry, 'framelx.desktop')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#232730] hover:bg-[#2c313d] text-slate-100 border border-white/[0.1] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Baixar .desktop</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-lg bg-[#111318] border border-white/[0.06] text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {desktopEntry}
          </pre>
        </section>
      </div>
    </div>
  );
};
