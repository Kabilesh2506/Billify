import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import {
  LayoutDashboard,
  Package,
  Boxes,
  Barcode,
  Receipt,
  Undo2,
  History,
  BarChart3,
  Users,
  Settings as SettingsIcon,
  LogOut,
  Sparkles
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();

  const menuItems = [
    { key: 'dashboard', path: '/', icon: LayoutDashboard, roles: ['Admin', 'Cashier'] },
    { key: 'billing', path: '/billing', icon: Receipt, roles: ['Admin', 'Cashier'] },
    { key: 'barcodes', path: '/barcodes', icon: Barcode, roles: ['Admin', 'Cashier'] },
    { key: 'history', path: '/history', icon: History, roles: ['Admin', 'Cashier'] },
    { key: 'reports', path: '/reports', icon: BarChart3, roles: ['Admin', 'Cashier'] },
    { key: 'returns', path: '/returns', icon: Undo2, roles: ['Admin', 'Cashier'] },
    { key: 'products', path: '/products', icon: Package, roles: ['Admin', 'Cashier'] },
    { key: 'stock', path: '/stock', icon: Boxes, roles: ['Admin'] },
    { key: 'users', path: '/users', icon: Users, roles: ['Admin'] },
    { key: 'settings', path: '/settings', icon: SettingsIcon, roles: ['Admin'] },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredMenu = menuItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="w-64 bg-maroon-950 text-cream-100 flex flex-col justify-between shadow-2xl h-screen sticky top-0 border-r border-gold-800/20">
      <div>
        {/* Sidebar Header / Branding */}
        <div className="p-6 border-b border-maroon-800 flex flex-col items-center">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-6 h-6 text-gold-400" />
            <h1 className="text-2xl font-bold font-serif tracking-wider text-gold-400">Billify</h1>
          </div>
          <span className="text-xs text-maroon-300 font-medium text-center uppercase tracking-widest">
            Sri Dhanalakshimi Silks
          </span>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="mt-6 px-4 space-y-1">
          {filteredMenu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.key}
                to={item.path}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-gold-500 text-maroon-950 shadow-md shadow-gold-500/10' 
                    : 'text-maroon-200 hover:bg-maroon-900/50 hover:text-gold-200'
                  }
                `}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-maroon-950' : 'text-gold-400'}`} />
                    <span>{t(`menu.${item.key}`)}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer User Info & Logout */}
      <div className="p-4 border-t border-maroon-900">
        <div className="bg-maroon-900/40 p-3 rounded-xl mb-3 border border-maroon-800/40 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-white truncate max-w-[120px]">{user?.full_name}</div>
            <div className="text-xs text-gold-400 font-medium">{user?.role}</div>
          </div>
          <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-gold-500/20 text-gold-300 rounded border border-gold-500/20">
            {t('common.online')}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-maroon-800 to-maroon-700 hover:from-maroon-700 hover:to-maroon-600 text-white py-2.5 px-4 rounded-lg text-sm font-semibold shadow-lg hover:shadow-maroon-900/25 transition-all duration-200 border border-maroon-600/30"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('menu.logout')}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
