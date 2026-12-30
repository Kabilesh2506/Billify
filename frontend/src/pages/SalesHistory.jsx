import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import BarcodeSVG from '../components/BarcodeSVG';
import { Search, FileText, Printer, X } from 'lucide-react';

const money = (v) => parseFloat(v || 0).toFixed(2);

const SalesHistory = () => {
  const { t } = useLang();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedBill, setSelectedBill] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    api.get('/settings/').then((res) => setSettings(res.data)).catch(() => {});
  }, []);

  const fetchBills = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await api.get('/billing/bills', { params });
      setBills(res.data);
    } catch (error) {
      console.error('Error loading bill history', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const d = setTimeout(fetchBills, 250);
    return () => clearTimeout(d);
  }, [searchQuery, startDate, endDate]);

  const handleOpenDetails = (bill) => {
    setSelectedBill(bill);
    setShowModal(true);
  };
  const handlePrint = () => window.print();

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('history.title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t('history.subtitle')}</p>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-cream-200/60 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('history.billNumber')}</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400"><Search className="w-4 h-4" /></span>
            <input type="text" placeholder={t('history.searchPlaceholder')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
          </div>
        </div>
        <div className="w-full md:w-48">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('history.fromDate')}</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600" />
        </div>
        <div className="w-full md:w-48">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('history.toDate')}</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600" />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4 pl-6">{t('common.serialNo')}</th>
                <th className="py-3 px-4">{t('billing.customer')}</th>
                <th className="py-3 px-4">{t('history.billNumber')}</th>
                <th className="py-3 px-4">{t('history.dateTime')}</th>
                <th className="py-3 px-4">{t('history.payment')}</th>
                <th className="py-3 px-4 text-center">{t('common.items')}</th>
                <th className="py-3 px-4 text-right">{t('billing.netAmount')}</th>
                <th className="py-3 px-4 pr-6 text-center">{t('billing.action')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin"></div>
                      <p className="mt-2 text-xs text-slate-400 font-medium">{t('history.loading')}</p>
                    </div>
                  </td>
                </tr>
              ) : bills.length > 0 ? (
                bills.map((bill, i) => (
                  <tr key={bill.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/20 transition-colors duration-150">
                    <td className="py-2 px-4 pl-6 text-slate-500">{i + 1}</td>
                    <td className="py-2 px-4">
                      {bill.customer_name || bill.customer_phone ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-700">{bill.customer_name || '-'}</span>
                          {bill.customer_phone && <span className="text-[10px] text-slate-400 font-mono">{bill.customer_phone}</span>}
                        </div>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="py-2 px-4 font-semibold text-maroon-900">{bill.bill_number}</td>
                    <td className="py-2 px-4">
                      <div className="flex flex-col text-slate-700">
                        <span className="font-medium">{new Date(bill.created_at).toLocaleDateString()}</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 font-mono">{new Date(bill.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </td>
                    <td className="py-2 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold
                        ${bill.payment_mode === 'Cash' ? 'bg-green-50 text-green-700' : ''}
                        ${bill.payment_mode === 'UPI' ? 'bg-blue-50 text-blue-700' : ''}
                        ${bill.payment_mode === 'Card' ? 'bg-orange-50 text-orange-700' : ''}`}>
                        {bill.payment_mode}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-center">{(bill.items || []).reduce((s, it) => s + (it.quantity || 0), 0)}</td>
                    <td className="py-2 px-4 text-right font-bold text-slate-800">₹{money(bill.total_amount)}</td>
                    <td className="py-2 px-4 pr-6 text-center">
                      <button onClick={() => handleOpenDetails(bill)} className="text-maroon-700 hover:text-maroon-900 bg-maroon-50 hover:bg-maroon-100/60 font-semibold text-xs py-1.5 px-3 rounded-lg transition-colors duration-150">
                        {t('history.view')}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">{t('history.noBills')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && selectedBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-cream-200/80 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-maroon-950 to-maroon-900 text-white p-5 flex justify-between items-center">
              <h2 className="text-lg font-bold font-serif text-gold-300 flex items-center gap-2">
                <FileText className="w-5 h-5 text-gold-400" />
                <span>{t('history.invoiceDetails')}</span>
              </h2>
              <button onClick={() => setShowModal(false)} className="text-maroon-200 hover:text-white p-1 rounded-lg"><X className="w-6 h-6" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div id="thermal-invoice" className="p-4 border border-slate-200 rounded-xl bg-cream-50/20 font-mono text-[11px] leading-relaxed text-black max-w-[80mm] mx-auto">
                <div className="text-center font-bold text-xs uppercase mb-1">{settings?.shop_name}</div>
                <div className="text-center text-[9px] mb-1">{settings?.address}</div>
                <div className="text-center text-[9px] mb-2">GSTIN: {settings?.gst_number}</div>
                <div className="border-t border-dashed border-black my-2"></div>
                <div className="flex justify-between">
                  <span>{t('billing.bill')}: {selectedBill.bill_number}</span>
                  <span>{new Date(selectedBill.created_at).toLocaleDateString()}</span>
                </div>
                <div>{t('history.cashier')}: {selectedBill.user?.full_name}</div>
                {selectedBill.customer_name && <div>{t('billing.customer')}: {selectedBill.customer_name}</div>}
                {selectedBill.customer_phone && <div>{t('billing.phone')}: {selectedBill.customer_phone}</div>}
                <div className="border-t border-dashed border-black my-2"></div>
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[9px]">
                    <span className="w-24 truncate">{t('billing.itemName')}</span>
                    <span className="w-6 text-center">{t('billing.qty')}</span>
                    <span className="w-12 text-right">{t('billing.price')}</span>
                    <span className="w-12 text-right">{t('common.total')}</span>
                  </div>
                  {selectedBill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="w-24 truncate">{item.product?.name}</span>
                      <span className="w-6 text-center">{item.quantity}</span>
                      <span className="w-12 text-right">{parseFloat(item.unit_price).toFixed(0)}</span>
                      <span className="w-12 text-right">{parseFloat(item.total_price).toFixed(0)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-black my-2"></div>
                <div className="space-y-0.5 text-[9px]">
                  <div className="flex justify-between"><span>{t('billing.subtotal')}</span><span>₹{money(selectedBill.subtotal)}</span></div>
                  {parseFloat(selectedBill.discount) > 0 && (
                    <div className="flex justify-between"><span>{t('billing.discount')}</span><span>-₹{money(selectedBill.discount)}</span></div>
                  )}
                  <div className="flex justify-between"><span>{t('billing.gst')}</span><span>₹{money(selectedBill.gst_amount)}</span></div>
                  <div className="flex justify-between font-bold text-[10px] pt-1 border-t border-dotted border-black"><span>{t('billing.netAmount')}</span><span>₹{money(selectedBill.total_amount)}</span></div>
                </div>
                <div className="border-t border-dashed border-black my-2"></div>
                <div className="text-center font-bold">{t('billing.payment')}: {selectedBill.payment_mode}</div>
                <div className="flex justify-center mt-2">
                  <BarcodeSVG value={selectedBill.bill_number} height={30} width={1.0} fontSize={9} margin={0} />
                </div>
                <div className="text-center text-[9px] mt-2 italic">{settings?.receipt_footer_msg}</div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-cream-50 flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold text-center">{t('billing.closeWindow')}</button>
              <button onClick={handlePrint} className="flex-1 py-2 bg-maroon-900 hover:bg-maroon-850 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow">
                <Printer className="w-4 h-4 text-gold-300" />
                <span>{t('billing.printReceipt')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesHistory;
