import React, { useRef, useState } from 'react';
import {
  Download,
  FileDown,
  LogOut,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { UserAccount, UserFitnessData } from '../types/fitness';
import { exportUserBackupJson, parseUserBackupJson } from '../utils/storage';

interface ProfileViewProps {
  user: UserAccount;
  data: UserFitnessData;
  onUpdateUser: (updated: UserAccount) => void;
  onImportData: (nextData: UserFitnessData) => void;
  onOpenPdfExport: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  data,
  onUpdateUser,
  onImportData,
  onOpenPdfExport,
  onLogout,
  onDeleteAccount,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onUpdateUser({
      ...user,
      name: name.trim(),
      email: email.trim().toLowerCase(),
    });
    flashNotice('Dados da conta atualizados com sucesso.');
  };

  const handleDownloadBackup = () => {
    const json = exportUserBackupJson(user, data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `florescer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flashNotice('Backup JSON baixado para o seu dispositivo.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseUserBackupJson(String(reader.result ?? ''));
      if (parsed) {
        onImportData(parsed);
        flashNotice('Backup restaurado com sucesso.');
      } else {
        flashNotice('Não foi possível ler este arquivo de backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const initial = (user.name.trim()[0] || 'F').toUpperCase();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-3xl bg-[#FDF3F7] border border-[#F2D3DF] flex items-center justify-center font-display text-2xl font-semibold text-[#C95B84] shrink-0">
          {initial}
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold text-[#3B2D39] truncate">
            {user.name}
          </h1>
          <p className="text-sm text-[#6E5D6B] truncate">{user.email}</p>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-2xl bg-[#EFF7F2] border border-[#CBE2D3] text-sm text-[#3F6B51]">
          {savedNotice}
        </div>
      )}

      {/* Account Data */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
          Dados da conta
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
              Nome ou apelido
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm focus:outline-none focus:border-[#C95B84]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
              E-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm focus:outline-none focus:border-[#C95B84]"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 h-10 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
          >
            Salvar alterações
          </button>
        </div>
      </form>

      {/* Preferences */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
          Preferências
        </h2>
        <div className="divide-y divide-[#F3EBF0]">
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#3B2D39]">Lembretes gentis</p>
              <p className="text-xs text-[#6E5D6B]">
                Preferência salva no seu perfil para avisos de rotina.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={user.preferences.remindersEnabled}
              onClick={() =>
                onUpdateUser({
                  ...user,
                  preferences: {
                    ...user.preferences,
                    remindersEnabled: !user.preferences.remindersEnabled,
                  },
                })
              }
              className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                user.preferences.remindersEnabled ? 'bg-[#C95B84]' : 'bg-[#E3D6DE]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  user.preferences.remindersEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#3B2D39]">Animações suaves</p>
              <p className="text-xs text-[#6E5D6B]">
                Transições leves ao navegar entre telas e flores.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={user.preferences.gentleAnimations}
              onClick={() =>
                onUpdateUser({
                  ...user,
                  preferences: {
                    ...user.preferences,
                    gentleAnimations: !user.preferences.gentleAnimations,
                  },
                })
              }
              className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                user.preferences.gentleAnimations ? 'bg-[#7C5DB8]' : 'bg-[#E3D6DE]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  user.preferences.gentleAnimations ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Data, Export & Privacy */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F6F2FD] text-[#7C5DB8] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
              Dados e privacidade
            </h2>
            <p className="text-xs leading-relaxed text-[#6E5D6B] mt-1">
              Como o banco em nuvem não foi ativado nesta sessão, seus registros ficam salvos separadamente por conta no armazenamento local deste navegador. Para manter uma cópia extra ou levar para outro dispositivo, exporte seu backup ou PDF completo abaixo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenPdfExport}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#FDF3F7] hover:bg-[#FBE6EE] text-[#C95B84] text-sm font-medium"
          >
            <FileDown className="w-4 h-4" />
            Exportar histórico em PDF
          </button>

          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#F6F2FD] hover:bg-[#EAE2FA] text-[#7C5DB8] text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Salvar backup (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#FAF6F8] hover:bg-[#F1E8EE] text-[#5E4E5B] text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Restaurar backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <div className="pt-4 border-t border-[#F3EBF0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl border border-[#E7D8E2] text-[#3B2D39] hover:bg-[#FAF6F8] text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sair da conta
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl text-[#A33058] hover:bg-[#FDF0F4] text-sm font-medium"
          >
            <Trash2 className="w-4 h-4" />
            Excluir conta e dados
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2D39]/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-md border border-[#EFE3EA] p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-semibold text-[#3B2D39]">
              Confirmar exclusão da conta
            </h3>
            <p className="text-sm text-[#6E5D6B] leading-relaxed">
              Esta ação apagará permanentemente sua conta e todos os seus treinos, corridas, caminhadas, exercícios personalizados e flores salvas neste navegador. Digite <strong>EXCLUIR</strong> para confirmar.
            </p>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="EXCLUIR"
              className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  setConfirmText('');
                }}
                className="px-4 h-10 rounded-xl text-sm text-[#6E5D6B] hover:bg-[#FAF6F8]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirmText.trim().toUpperCase() !== 'EXCLUIR'}
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  onDeleteAccount();
                }}
                className="px-5 h-10 rounded-xl bg-[#B1466F] disabled:opacity-40 text-white text-sm font-medium"
              >
                Excluir definitivamente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
