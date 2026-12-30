import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { Calendar, Clock, ShoppingBag, Languages } from 'lucide-react';

const Navbar = () => {
  const { user } = useAuth();
  const { t, lang, setLang } = useLang();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const locale = lang === 'ta' ? 'ta-IN' : 'en-US';

  const formatDate = (date) => {
    return date.toLocaleDateString(locale, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  return (
    <header className="h-14 bg-white border-b border-cream-200 flex items-center justify-between px-5 shadow-sm">
      {/* Brand Header */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-maroon-900 to-maroon-700 flex items-center justify-center text-gold-400 shadow-sm shadow-maroon-900/10">
          <ShoppingBag className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base font-bold font-serif text-maroon-950 leading-tight">{t('common.shopName')}</h2>
          <p className="text-[9px] font-semibold text-gold-600 tracking-[0.22em] uppercase">{t('common.tagline')}</p>
        </div>
      </div>

      {/* Clock and Meta Information */}
      <div className="flex items-center gap-6">
        {/* App-wide language toggle */}
        <div className="inline-flex items-center rounded-lg border border-cream-200 overflow-hidden text-xs font-bold shadow-sm">
          <span className="px-2 flex items-center text-slate-400"><Languages className="w-3.5 h-3.5" /></span>
          <button onClick={() => setLang('en')} className={`px-2.5 py-1.5 transition-colors ${lang === 'en' ? 'bg-maroon-900 text-gold-300' : 'bg-white text-slate-500 hover:bg-cream-50'}`}>EN</button>
          <button onClick={() => setLang('ta')} className={`px-2.5 py-1.5 transition-colors ${lang === 'ta' ? 'bg-maroon-900 text-gold-300' : 'bg-white text-slate-500 hover:bg-cream-50'}`}>தமிழ்</button>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-1.5 bg-cream-50 px-3 py-1.5 rounded-full border border-cream-200">
            <Calendar className="w-3.5 h-3.5 text-maroon-600" />
            <span>{formatDate(time)}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-cream-50 px-3 py-1.5 rounded-full border border-cream-200 w-32 justify-center">
            <Clock className="w-3.5 h-3.5 text-gold-600" />
            <span>{formatTime(time)}</span>
          </div>
        </div>

        {/* User Card */}
        <div className="flex items-center gap-3 border-l border-slate-200 pl-6">
          <div className="w-8 h-8 rounded-full bg-gold-100 flex items-center justify-center font-bold text-sm text-gold-700 border border-gold-300">
            {user?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-semibold text-slate-700 leading-none">{user?.full_name}</div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
