import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { GOOGLE_SCOPES, isValidGoogleClientId } from '../lib/firebaseAuth';
import type { Translation } from '../lib/i18n';

interface GoogleSetupWizardProps {
  t: Translation;
  savedClientId: string;
  useCustomAuth: boolean;
  isLoggingIn: boolean;
  onSaveAndConnect: (clientId: string) => void;
  onRemoveClientId: () => void;
  onSelectMode: (useCustom: boolean) => void;
}

const ALL_COPYABLE_SCOPES = [
  ...GOOGLE_SCOPES,
];

function maskClientId(id: string): string {
  if (id.length <= 28) return id;
  return `${id.slice(0, 12)}…${id.slice(-26)}`;
}

export const GoogleSetupWizard: React.FC<GoogleSetupWizardProps> = ({
  t,
  savedClientId,
  useCustomAuth,
  isLoggingIn,
  onSaveAndConnect,
  onRemoveClientId,
  onSelectMode,
}) => {
  const [expanded, setExpanded] = useState(!savedClientId);
  const [step, setStep] = useState<number>(savedClientId ? 4 : 0);
  const [draftId, setDraftId] = useState(savedClientId);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origins = useMemo(() => {
    const list: string[] = ['http://localhost:3470'];
    if (typeof window !== 'undefined' && window.location.origin) {
      const current = window.location.origin;
      if (current && !list.includes(current)) {
        list.push(current);
      }
    }
    return list;
  }, []);

  const isDraftValid = isValidGoogleClientId(draftId);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Fallback ignored; text remains selectable
    }
  };

  const stepTitles = [
    t.byoStep1Title,
    t.byoStep2Title,
    t.byoStep3Title,
    t.byoStep4Title,
    t.byoStep5Title,
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDraftValid) return;
    onSaveAndConnect(draftId.trim());
    setExpanded(false);
  };

  return (
    <section
      className={`rounded-xl border transition-colors overflow-hidden ${
        useCustomAuth && savedClientId
          ? 'bg-[#1b1e24] border-[#00b8d4]/60'
          : 'bg-[#1b1e24] border-white/[0.1]'
      }`}
    >
      {/* Header / Collapsed summary */}
      <div className="p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#232730] border border-white/[0.08] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#00b8d4]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">{t.byoTitle}</h2>
              {useCustomAuth && savedClientId ? (
                <span className="text-[11px] font-medium text-[#57d99b] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.byoBadgeActive}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-[#4dd7ee]">
                  {t.byoBadgeRecommended}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed max-w-2xl">
              {t.byoSubtitle}
            </p>
            {savedClientId && (
              <p className="mt-1.5 text-[11px] font-mono text-slate-300 truncate">
                Client ID: {maskClientId(savedClientId)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectMode(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              useCustomAuth
                ? 'bg-[#00b8d4] text-[#0b121a]'
                : 'bg-[#232730] hover:bg-[#2c313d] text-slate-200 border border-white/[0.1]'
            }`}
          >
            {t.byoModeOwn}
          </button>
          <button
            type="button"
            onClick={() => onSelectMode(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              !useCustomAuth
                ? 'bg-[#2c3340] text-white border border-white/[0.2]'
                : 'bg-[#232730] hover:bg-[#2c313d] text-slate-300 border border-white/[0.08]'
            }`}
          >
            {t.byoModeDefault}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-[#14161b] border border-white/[0.08] transition-colors whitespace-nowrap"
          >
            <span>{expanded ? t.byoHideGuide : t.byoOpenGuide}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Interactive 5-Step Wizard */}
      {expanded && (
        <div className="border-t border-white/[0.08] bg-[#14161b] p-5 space-y-5">
          {/* Step Progress Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {stepTitles.map((title, idx) => {
              const active = step === idx;
              const done = idx < step || (idx === 4 && Boolean(savedClientId));
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors flex items-center gap-2 ${
                    active
                      ? 'bg-[#00b8d4]/15 border-[#00b8d4]/60 text-white'
                      : done
                      ? 'bg-[#1b1e24] border-[#2ec27e]/35 text-slate-200 hover:border-[#2ec27e]/60'
                      : 'bg-[#1b1e24] border-white/[0.07] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[#00b8d4] text-[#0b121a]'
                        : done
                        ? 'bg-[#2ec27e]/20 text-[#57d99b]'
                        : 'bg-white/[0.08] text-slate-400'
                    }`}
                  >
                    {done && !active ? <Check className="w-3 h-3" aria-hidden="true" /> : idx + 1}
                  </span>
                  <span className="text-[11px] font-medium truncate">
                    {title.replace(/^\d+\.\s*/, '')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Step Content */}
          <div className="rounded-lg border border-white/[0.08] bg-[#1b1e24] p-4 space-y-3">
            {step === 0 && (
              <>
                <h3 className="text-sm font-semibold text-white">{t.byoStep1Title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{t.byoStep1Desc}</p>
                <div className="pt-1">
                  <a
                    href="https://console.cloud.google.com/projectcreate"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] transition-colors"
                  >
                    <span>{t.byoStep1Btn}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <p className="text-[11px] text-slate-400 border-l-2 border-[#00b8d4]/60 pl-3">
                  {t.byoStep1Tip}
                </p>
              </>
            )}

            {step === 1 && (
              <>
                <h3 className="text-sm font-semibold text-white">{t.byoStep2Title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{t.byoStep2Desc}</p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <a
                    href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
                  >
                    <span>{t.byoStep2DriveBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href="https://console.cloud.google.com/apis/library/photoslibrary.googleapis.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
                  >
                    <span>{t.byoStep2PhotosBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h3 className="text-sm font-semibold text-white">{t.byoStep3Title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{t.byoStep3Desc}</p>
                <div>
                  <a
                    href="https://console.cloud.google.com/apis/credentials/consent"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
                  >
                    <span>{t.byoStep3Btn}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-slate-400">{t.byoStep3ScopesLabel}</div>
                  <div className="space-y-1.5">
                    {ALL_COPYABLE_SCOPES.map((scope) => {
                      const copied = copiedKey === scope;
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => copyText(scope, scope)}
                          className="w-full px-3 py-2 rounded-md bg-[#14161b] hover:bg-[#1e222a] border border-white/[0.08] flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <code className="text-[11px] font-mono text-[#4dd7ee] break-all">
                            {scope}
                          </code>
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 shrink-0">
                            {copied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#57d99b]" aria-hidden="true" />
                                <span className="text-[#57d99b]">{t.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.copy}</span>
                              </>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 border-l-2 border-[#00b8d4]/60 pl-3">
                  {t.byoStep3Tip}
                </p>
              </>
            )}

            {step === 3 && (
              <>
                <h3 className="text-sm font-semibold text-white">{t.byoStep4Title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{t.byoStep4Desc}</p>
                <div>
                  <a
                    href="https://console.cloud.google.com/apis/credentials/oauthclient"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-[#4dd7ee] border border-white/[0.1] transition-colors"
                  >
                    <span>{t.byoStep4Btn}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-slate-400">{t.byoStep4OriginsLabel}</div>
                  <div className="space-y-1.5">
                    {origins.map((origin) => {
                      const copied = copiedKey === origin;
                      return (
                        <button
                          key={origin}
                          type="button"
                          onClick={() => copyText(origin, origin)}
                          className="w-full px-3 py-2 rounded-md bg-[#14161b] hover:bg-[#1e222a] border border-white/[0.08] flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <code className="text-[11.5px] font-mono text-[#4dd7ee]">{origin}</code>
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 shrink-0">
                            {copied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#57d99b]" aria-hidden="true" />
                                <span className="text-[#57d99b]">{t.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.copy}</span>
                              </>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 border-l-2 border-[#00b8d4]/60 pl-3">
                  {t.byoStep4Tip}
                </p>
              </>
            )}

            {step === 4 && (
              <form onSubmit={handleSubmit} className="space-y-3">
                <h3 className="text-sm font-semibold text-white">{t.byoStep5Title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{t.byoStep5Desc}</p>

                <div>
                  <label htmlFor="byo-client-id" className="block text-xs text-slate-400 mb-1">
                    {t.byoClientIdLabel}
                  </label>
                  <input
                    id="byo-client-id"
                    type="text"
                    value={draftId}
                    onChange={(e) => setDraftId(e.target.value)}
                    placeholder={t.byoClientIdPlaceholder}
                    spellCheck={false}
                    className={`w-full px-3 py-2 rounded-lg bg-[#14161b] border text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none ${
                      !draftId.trim()
                        ? 'border-white/[0.12] focus:border-[#00b8d4]'
                        : isDraftValid
                        ? 'border-[#2ec27e]/60 focus:border-[#2ec27e]'
                        : 'border-[#f66151]/60 focus:border-[#f66151]'
                    }`}
                  />
                  {draftId.trim() && (
                    <p
                      className={`mt-1 text-[11px] ${
                        isDraftValid ? 'text-[#57d99b]' : 'text-[#f66151]'
                      }`}
                    >
                      {isDraftValid ? t.byoClientIdValid : t.byoClientIdInvalid}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={!isDraftValid || isLoggingIn}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#00b8d4] hover:bg-[#22cbe6] text-[#0b121a] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <span>{t.byoSaveAndConnect}</span>
                  </button>
                  {savedClientId && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftId('');
                        onRemoveClientId();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white bg-[#232730] border border-white/[0.08] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.byoRemoveId}</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-400">{t.byoPrivacyNote}</p>
              </form>
            )}
          </div>

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-[#1b1e24] border border-white/[0.08] disabled:opacity-35 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.byoStepPrev}</span>
            </button>

            <span className="text-[11px] font-mono text-slate-500">
              {step + 1} / {stepTitles.length}
            </span>

            <button
              type="button"
              onClick={() => setStep((prev) => Math.min(stepTitles.length - 1, prev + 1))}
              disabled={step === stepTitles.length - 1}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#232730] hover:bg-[#2c313d] text-white border border-white/[0.1] disabled:opacity-35 transition-colors"
            >
              <span>{t.byoStepNext}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
