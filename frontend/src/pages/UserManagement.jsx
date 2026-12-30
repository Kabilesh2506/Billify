import React, { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import { Edit2, Trash2, X, Check, UserPlus, AlertCircle } from 'lucide-react';

const UserManagement = () => {
  const { t } = useLang();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '', password: '', full_name: '', role: 'Cashier', status: 'Active',
  });
  const [formError, setFormError] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/');
      setUsers(res.data);
    } catch (error) {
      console.error('Error loading users list', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleOpenModal = (user = null) => {
    if (user) {
      setCurrentUser(user);
      setFormData({ username: user.username, password: '', full_name: user.full_name, role: user.role, status: user.status });
    } else {
      setCurrentUser(null);
      setFormData({ username: '', password: '', full_name: '', role: 'Cashier', status: 'Active' });
    }
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (currentUser) {
        const payload = { full_name: formData.full_name, role: formData.role, status: formData.status };
        if (formData.password) payload.password = formData.password;
        await api.put(`/users/${currentUser.id}`, payload);
      } else {
        if (!formData.password) {
          setFormError('Password is required for new accounts');
          return;
        }
        await api.post('/users/', formData);
      }
      setModalOpen(false);
      fetchUsers();
    } catch (error) {
      setFormError(getErrorMessage(error, 'Failed to save user account details.'));
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm(t('users.confirmDelete'))) return;
    try {
      await api.delete(`/users/${userId}`);
      fetchUsers();
    } catch (error) {
      alert(getErrorMessage(error));
    }
  };

  const roleLabel = (r) => (r === 'Admin' ? t('users.admin') : t('users.cashier'));

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('users.title')}</h1>
          <p className="text-slate-500 text-sm mt-1">{t('users.subtitle')}</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-2.5 px-5 rounded-lg shadow-lg hover:shadow-maroon-900/20 active:scale-[0.98] transition-all duration-200 border border-maroon-700/20">
          <UserPlus className="w-5 h-5 text-gold-300" />
          <span>{t('users.addUser')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 text-center py-12">
            <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin mx-auto"></div>
            <p className="mt-2 text-xs text-slate-400 font-medium">{t('common.loading')}</p>
          </div>
        ) : users.length > 0 ? (
          users.map((u) => (
            <div key={u.id} className="bg-white p-6 rounded-2xl shadow-sm border border-cream-200/65 flex flex-col justify-between hover:shadow-md transition-all duration-300">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-cream-100 flex items-center justify-center font-bold text-sm text-gold-700 border border-gold-300">
                    {u.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 leading-tight">{u.full_name}</h4>
                    <span className="text-xs text-slate-400 font-medium">@{u.username}</span>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${u.role === 'Admin' ? 'bg-maroon-50 text-maroon-700 border border-maroon-100' : 'bg-gold-50 text-gold-800 border border-gold-100'}`}>
                  {roleLabel(u.role)}
                </span>
              </div>

              <div className="mt-6 pt-4 border-t border-cream-100 flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${u.status === 'Active' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></span>
                  <span className="text-xs font-semibold text-slate-500">{u.status === 'Active' ? t('common.active') : t('common.inactive')}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleOpenModal(u)} className="p-1.5 text-slate-400 hover:text-gold-600 rounded-lg hover:bg-gold-50 transition-colors"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => handleDeleteUser(u.id)} className="p-1.5 text-slate-400 hover:text-maroon-700 rounded-lg hover:bg-maroon-50 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-3 text-center py-12 text-slate-400">{t('users.noUsers')}</div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-cream-200/80 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-maroon-950 text-white p-5 flex justify-between items-center">
              <h2 className="text-lg font-bold font-serif text-gold-300">{currentUser ? t('users.editUser') : t('users.createUser')}</h2>
              <button onClick={() => setModalOpen(false)} className="text-maroon-200 hover:text-white p-1 rounded-lg"><X className="w-6 h-6" /></button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-5">
              {formError && (
                <div className="p-3 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" /><span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('users.fullName')} *</label>
                <input type="text" required value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('users.username')} *</label>
                <input type="text" required disabled={!!currentUser} value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm disabled:bg-slate-50" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('users.password')} {currentUser ? '' : '*'}</label>
                <input type="password" required={!currentUser} placeholder={currentUser ? t('users.passwordHint') : ''} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('users.role')}</label>
                  <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm bg-white">
                    <option value="Cashier">{t('users.cashier')}</option>
                    <option value="Admin">{t('users.admin')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('common.status')}</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm bg-white">
                    <option value="Active">{t('common.active')}</option>
                    <option value="Inactive">{t('common.inactive')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 mt-5">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold">{t('common.cancel')}</button>
                <button type="submit" className="px-5 py-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white rounded-lg text-sm font-semibold shadow-lg hover:shadow-maroon-900/10 transition-all duration-200 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{t('users.saveUser')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
