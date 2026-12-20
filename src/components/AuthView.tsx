import React, { useState } from 'react';
import { Eye, EyeOff, Flower2 } from 'lucide-react';
import { UserAccount } from '../types/fitness';
import { loginUser, registerUser } from '../utils/storage';

interface AuthViewProps {
  onAuthenticated: (user: UserAccount) => void;
}

const AUTH_BG_SRC = '/src/assets/images/auth_botanical_hero_1797786892663.jpg';

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('As senhas digitadas não coincidem.');
          setLoading(false);
          return;
        }
        const res = await registerUser(name, email, password);
        if (!res.ok) {
          setError(res.error);
        } else {
          onAuthenticated(res.user);
        }
      } else {
        const res = await loginUser(email, password);
        if (!res.ok) {
          setError(res.error);
        } else {
          onAuthenticated(res.user);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FFFBFD] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden bg-white border border-[#EFE3EA] shadow-[0_12px_40px_-18px_rgba(201,91,132,0.18)]">
        {/* Botanical Illustration Panel */}
        <div className="relative bg-[#FFF9FB] min-h-[220px] lg:min-h-[560px] flex flex-col items-center justify-center p-8 text-center overflow-hidden">
          <img
            src={AUTH_BG_SRC}
            alt="Ilustração botânica delicada com flores rosa e lilás em aquarela"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-90"
          />
          <div className="relative z-10 max-w-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/90 text-[#C95B84] flex items-center justify-center mb-4 shadow-sm">
              <Flower2 className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#3B2D39] tracking-tight">
              Florescer
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5E4E5B]">
              Um diário tranquilo para registrar suas corridas, caminhadas e treinos — e ver seu jardim crescer um dia de cada vez.
            </p>
          </div>
        </div>

        {/* Auth Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FDF3F7] mb-7">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 py-2.5 px-3 text-sm font-medium rounded-lg transition-colors min-h-[42px] whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#C95B84] shadow-sm'
                  : 'text-[#6E5D6B] hover:text-[#3B2D39]'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 py-2.5 px-3 text-sm font-medium rounded-lg transition-colors min-h-[42px] whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#C95B84] shadow-sm'
                  : 'text-[#6E5D6B] hover:text-[#3B2D39]'
              }`}
            >
              Criar conta
            </button>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#3B2D39]">
            {mode === 'login' ? 'Bem-vinda de volta' : 'Comece seu diário'}
          </h2>
          <p className="mt-1 text-sm text-[#6E5D6B]">
            {mode === 'login'
              ? 'Entre com seu e-mail e senha para acessar seus registros.'
              : 'Crie sua conta individual para guardar sua rotina de exercícios.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5" htmlFor="auth-name">
                  Nome ou apelido
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Como prefere ser chamada?"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm text-[#3B2D39] placeholder:text-[#A08E9C] focus:outline-none focus:border-[#C95B84] focus:ring-2 focus:ring-[#FBE6EE]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5" htmlFor="auth-email">
                E-mail
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm text-[#3B2D39] placeholder:text-[#A08E9C] focus:outline-none focus:border-[#C95B84] focus:ring-2 focus:ring-[#FBE6EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5" htmlFor="auth-pass">
                Senha
              </label>
              <div className="relative">
                <input
                  id="auth-pass"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Mínimo de 6 caracteres' : 'Sua senha'}
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm text-[#3B2D39] placeholder:text-[#A08E9C] focus:outline-none focus:border-[#C95B84] focus:ring-2 focus:ring-[#FBE6EE]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#8B7888] hover:text-[#3B2D39]"
                  aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5" htmlFor="auth-confirm">
                  Confirmar senha
                </label>
                <input
                  id="auth-confirm"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita sua senha"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm text-[#3B2D39] placeholder:text-[#A08E9C] focus:outline-none focus:border-[#C95B84] focus:ring-2 focus:ring-[#FBE6EE]"
                />
              </div>
            )}

            {error && (
              <p className="text-xs text-[#A33058] bg-[#FDF0F4] border border-[#F2C6D6] rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] disabled:opacity-60 text-white font-medium text-sm transition-colors"
            >
              {loading
                ? 'Aguarde...'
                : mode === 'login'
                ? 'Entrar no meu diário'
                : 'Criar minha conta'}
            </button>
          </form>

          <p className="mt-6 text-[11px] leading-relaxed text-[#7E6D7B] text-center">
            Os dados são armazenados separadamente por conta neste navegador. Você pode exportar um backup ou gerar o PDF de musculação quando quiser no seu Perfil.
          </p>
        </div>
      </div>
    </div>
  );
};
