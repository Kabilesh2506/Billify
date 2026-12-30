import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { Lock, User as UserIcon, Sparkles, ShoppingBag, Languages, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { t, lang, setLang } = useLang();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.message || t('login.loginFailed'));
    } finally {
      setLoading(false);
    }
  };

  const LangToggle = () => (
    <div className="inline-flex items-center rounded-lg border border-gold-500/40 overflow-hidden text-xs font-bold shadow-sm">
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-3 py-1.5 transition-colors ${lang === 'en' ? 'bg-gold-500 text-maroon-950' : 'bg-transparent text-gold-300 hover:bg-maroon-900/40'}`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLang('ta')}
        className={`px-3 py-1.5 transition-colors ${lang === 'ta' ? 'bg-gold-500 text-maroon-950' : 'bg-transparent text-gold-300 hover:bg-maroon-900/40'}`}
      >
        தமிழ்
      </button>
    </div>
  );

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-maroon-950 overflow-hidden font-sans p-4">
      <div className="silk-wave opacity-40"></div>
      <div className="silk-wave-2 opacity-30"></div>

      <div className="relative w-full max-w-4xl glass-card rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row border border-gold-500/20 z-10">

        {/* Left Side: Showroom Banner */}
        <div className="w-full md:w-1/2 bg-gradient-to-b from-maroon-900 via-maroon-950 to-black p-8 flex flex-col justify-between text-white relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C5A059_1px,transparent_1px)] [background-size:16px_16px]"></div>

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-8 h-8 text-gold-400" />
              <span className="font-serif text-2xl font-bold tracking-widest text-gold-400">{t('common.appName')}</span>
            </div>
            {/* Language toggle (top-left panel) */}
            <LangToggle />
          </div>

          <div className="my-10 space-y-4 relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold font-serif leading-tight text-cream-100">
              {t('login.heroTitle')}
            </h2>
            <p className="text-sm text-maroon-200 font-light leading-relaxed">
              {t('login.heroDesc')}
            </p>

            <div className="pt-6 flex justify-center">
              <svg className="w-48 h-48 text-gold-400/80 filter drop-shadow-md animate-pulse" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 50C60 30 140 70 180 50V150C140 170 60 130 20 150V50Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
                <path d="M40 70C80 55 120 85 160 70" stroke="currentColor" strokeWidth="1.5" />
                <path d="M50 90C90 75 110 105 150 90" stroke="currentColor" strokeWidth="1.5" />
                <path d="M100 30V45M100 45C90 45 80 50 80 60C80 70 120 70 120 80C120 90 110 95 100 95M100 45C110 45 120 50 120 60" stroke="#C5A059" strokeWidth="2" strokeLinecap="round" />
                <rect x="70" y="120" width="60" height="35" rx="3" fill="#C5A059" fillOpacity="0.2" stroke="#C5A059" strokeWidth="2" />
                <circle cx="100" cy="138" r="8" fill="#C5A059" />
              </svg>
            </div>
          </div>

          <div className="text-[10px] text-gold-500/80 font-bold uppercase tracking-[0.2em] border-t border-maroon-800/60 pt-4 flex justify-between relative z-10">
            <span>{t('common.tagline')}</span>
            <span>v1.0.0</span>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-white/95">
          <div className="mb-8 text-center md:text-left">
            <h3 className="text-2xl md:text-3xl font-bold font-serif text-maroon-950">{t('common.shopName')}</h3>
            <p className="text-xs text-gold-600 font-medium tracking-wide mt-1">
              {t('login.poweredBy')}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-sm flex items-center gap-2">
              <span className="font-semibold">{t('common.error')}:</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t('login.username')}</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <UserIcon className="w-5 h-5" />
                </span>
                <input
                  type="text"
                  required
                  placeholder={t('login.usernamePlaceholder')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-maroon-600 focus:border-transparent transition-all duration-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{t('login.password')}</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Lock className="w-5 h-5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-maroon-600 focus:border-transparent transition-all duration-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-maroon-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-maroon-700 focus:ring-maroon-600 border-slate-300 accent-maroon-800"
                />
                <span>{t('login.rememberMe')}</span>
              </label>
              <a href="#" onClick={(e) => {e.preventDefault(); alert(t('login.forgotPasswordMsg'))}} className="text-sm font-semibold text-maroon-700 hover:text-maroon-900 transition-colors duration-150">
                {t('login.forgotPassword')}
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white rounded-lg font-semibold shadow-xl shadow-maroon-900/10 hover:shadow-maroon-900/20 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 border border-maroon-700/30"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-gold-300" />
                  <span>{t('login.accessTerminal')}</span>
                </>
              )}
            </button>
          </form>

          {/* Language toggle (form side, always visible) */}
          <div className="mt-6 flex items-center justify-center gap-2 text-slate-500">
            <Languages className="w-4 h-4 text-maroon-600" />
            <span className="text-xs font-semibold">{t('common.language')}:</span>
            <div className="inline-flex items-center rounded-lg border border-slate-200 overflow-hidden text-xs font-bold">
              <button type="button" onClick={() => setLang('en')} className={`px-3 py-1.5 transition-colors ${lang === 'en' ? 'bg-maroon-900 text-gold-300' : 'bg-white text-slate-600 hover:bg-cream-50'}`}>English</button>
              <button type="button" onClick={() => setLang('ta')} className={`px-3 py-1.5 transition-colors ${lang === 'ta' ? 'bg-maroon-900 text-gold-300' : 'bg-white text-slate-600 hover:bg-cream-50'}`}>தமிழ்</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
