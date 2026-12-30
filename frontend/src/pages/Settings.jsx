import React, { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import { Save, Sparkles, AlertCircle, CheckCircle, Store } from 'lucide-react';

const Settings = () => {
  const { t } = useLang();
  const [formData, setFormData] = useState({
    shop_name: '', address: '', phone: '', gst_number: '',
    default_gst_rate: 5.0, receipt_header_msg: '', receipt_footer_msg: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await api.get('/settings/');
        const data = res.data;
        setFormData({
          shop_name: data.shop_name,
          address: data.address,
          phone: data.phone,
          gst_number: data.gst_number,
          default_gst_rate: parseFloat(data.default_gst_rate),
          receipt_header_msg: data.receipt_header_msg,
          receipt_footer_msg: data.receipt_footer_msg,
        });
      } catch (err) {
        console.error('Failed to load settings', err);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.put('/settings/', formData);
      setSuccess(t('settings.settingsSaved'));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-cream-50">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin"></div>
          <p className="mt-3 text-sm text-slate-500 font-medium">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  const field = (label, key, type = 'text', colSpan = false, required = true) => (
    <div className={colSpan ? 'md:col-span-2' : ''}>
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}{required ? ' *' : ''}</label>
      <input
        type={type}
        step={type === 'number' ? '0.01' : undefined}
        required={required}
        value={formData[key]}
        onChange={(e) => setFormData({ ...formData, [key]: type === 'number' ? (parseFloat(e.target.value) || 0) : e.target.value })}
        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm"
      />
    </div>
  );

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('settings.title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t('settings.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-cream-200/60">
          <h3 className="text-lg font-bold font-serif text-maroon-950 mb-6 flex items-center gap-2">
            {t('settings.title')} <Store className="w-5 h-5 text-gold-500" />
          </h3>

          {error && (
            <div className="mb-6 p-4 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-600 text-green-800 rounded-r-lg text-sm flex items-center gap-2">
              <CheckCircle className="w-5 h-5 shrink-0" /><span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {field(t('settings.shopName'), 'shop_name')}
              {field(t('settings.phone'), 'phone')}
              {field(t('settings.address'), 'address', 'text', true)}
              {field(t('settings.gstNumber'), 'gst_number')}
              {field(t('settings.defaultGstRate'), 'default_gst_rate', 'number')}
              {field(t('settings.receiptHeader'), 'receipt_header_msg', 'text', false, false)}
              {field(t('settings.receiptFooter'), 'receipt_footer_msg', 'text', false, false)}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-4">
              <button type="submit" disabled={saving} className="bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-3 px-8 rounded-lg shadow-lg hover:shadow-maroon-900/10 transition-all duration-200 flex items-center justify-center gap-2 border border-maroon-700/20 disabled:opacity-50">
                {saving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold-300" />
                    <span>{t('settings.saveSettings')}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-gradient-to-b from-maroon-950 to-maroon-900 p-6 rounded-2xl shadow-xl text-white border border-gold-500/20 flex flex-col justify-between min-h-[300px]">
          <div>
            <h4 className="font-serif text-lg text-gold-400 font-bold mb-4 flex items-center gap-1.5">
              <Sparkles className="w-5 h-5" />
              <span>{t('common.appName')}</span>
            </h4>
            <p className="text-xs text-maroon-200 leading-relaxed font-light">{t('settings.subtitle')}</p>
          </div>
          <div className="border-t border-maroon-800/60 pt-4 text-[10px] text-gold-500 font-bold uppercase tracking-[0.2em] flex justify-between">
            <span>{t('common.shopName')}</span>
            <span>Kanchipuram</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
