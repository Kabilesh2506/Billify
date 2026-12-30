import React, { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import { Search, Undo2, AlertCircle, CheckCircle } from 'lucide-react';

const money = (v) => parseFloat(v || 0).toFixed(2);

const ReturnExchange = () => {
  const { t } = useLang();

  const [billNumber, setBillNumber] = useState('');
  const [bill, setBill] = useState(null);
  const [returnedQuantities, setReturnedQuantities] = useState({});
  const [reason, setReason] = useState('');
  const [recentReturns, setRecentReturns] = useState([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const loadRecentReturns = async () => {
    try {
      const res = await api.get('/returns/');
      setRecentReturns(res.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadRecentReturns(); }, []);

  const handleSearchBill = async (e) => {
    e.preventDefault();
    if (!billNumber.trim()) return;
    setError(''); setBill(null); setSuccess(''); setLoading(true);
    try {
      const res = await api.get(`/billing/bills/number/${encodeURIComponent(billNumber.trim())}`);
      setBill(res.data);
      const qtys = {};
      res.data.items.forEach((item) => { qtys[item.id] = 0; });
      setReturnedQuantities(qtys);
    } catch (err) {
      setError(t('returns.billNotFound'));
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = (itemId, maxQty, delta) => {
    setReturnedQuantities((prev) => {
      const current = prev[itemId] || 0;
      const next = current + delta;
      if (next >= 0 && next <= maxQty) return { ...prev, [itemId]: next };
      return prev;
    });
  };

  // Compute already-returned quantities per product for the loaded bill
  const alreadyReturnedByProduct = {};
  if (bill) {
    recentReturns
      .filter((r) => r.bill_id === bill.id)
      .forEach((r) => {
        (r.returned_items || []).forEach((prev) => {
          alreadyReturnedByProduct[prev.product_id] =
            (alreadyReturnedByProduct[prev.product_id] || 0) + (prev.quantity || 0);
        });
      });
  }

  const getReturnableQty = (item) => {
    const already = alreadyReturnedByProduct[item.product_id] || 0;
    return Math.max(0, item.quantity - already);
  };

  // Prorate original bill discount and GST to match server-side refund calculation
  const calcItemRefund = (item, qty) => {
    if (!bill || !qty) return 0;
    const subtotal = parseFloat(bill.subtotal || 0);
    const discount = parseFloat(bill.discount || 0);
    const gst = parseFloat(bill.gst_amount || 0);
    const unitGross = item.quantity > 0 ? parseFloat(item.total_price || 0) / item.quantity : parseFloat(item.unit_price || 0);
    const itemGross = unitGross * qty;
    const ratio = subtotal > 0 ? itemGross / subtotal : 0;
    return Math.max(0, itemGross - discount * ratio + gst * ratio);
  };

  const totalRefund = bill
    ? bill.items.reduce((sum, item) => sum + calcItemRefund(item, returnedQuantities[item.id] || 0), 0)
    : 0;

  const handleProcessReturn = async () => {
    const returnedItemsList = [];
    bill.items.forEach((item) => {
      const qty = returnedQuantities[item.id] || 0;
      if (qty > 0) {
        returnedItemsList.push({
          product_id: item.product_id,
          product_name: item.product?.name || 'Unknown Product',
          quantity: qty,
          refund_amount: Number(calcItemRefund(item, qty).toFixed(2)),
        });
      }
    });

    if (returnedItemsList.length === 0) {
      setError(t('returns.selectAtLeastOne'));
      return;
    }
    if (!reason.trim()) {
      setError(t('returns.enterReason'));
      return;
    }

    setLoading(true); setError('');
    try {
      const res = await api.post('/returns/', {
        bill_id: bill.id,
        refund_amount: Number(totalRefund.toFixed(2)),
        reason: reason,
        returned_items: returnedItemsList,
      });
      setSuccess(`${t('returns.returnSuccess')} ₹${parseFloat(res.data.refund_amount).toFixed(2)}`);
      setBill(null);
      setBillNumber('');
      setReason('');
      loadRecentReturns();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to process return.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('returns.title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t('returns.subtitle')}</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-cream-200/60 max-w-2xl">
        <form onSubmit={handleSearchBill} className="flex gap-4">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400"><Search className="w-5 h-5" /></span>
            <input type="text" required placeholder={t('returns.billNumberPlaceholder')} value={billNumber} onChange={(e) => setBillNumber(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
          </div>
          <button type="submit" disabled={loading} className="bg-maroon-900 hover:bg-maroon-800 text-white font-semibold py-2.5 px-6 rounded-lg text-sm transition-all duration-200">
            {t('returns.search')}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3.5 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-xs flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 p-3.5 bg-green-50 border-l-4 border-green-600 text-green-800 rounded-r-lg text-xs flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 shrink-0" /><span>{success}</span>
          </div>
        )}
      </div>

      {bill && (
        <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="bg-cream-100/30 p-5 border-b border-cream-200/60 flex flex-col md:flex-row justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('returns.billDetails')}</span>
              <h3 className="text-base font-bold text-maroon-950 font-serif mt-0.5">{bill.bill_number}</h3>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('billing.netAmount')}</span>
              <p className="text-base font-bold text-slate-800 mt-0.5">₹{money(bill.total_amount)}</p>
            </div>
          </div>

          <div className="p-6">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">{t('returns.selectItems')}</h4>
            <div className="space-y-4">
              {bill.items.map((item) => (
                <div key={item.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl bg-cream-50/30 border border-cream-200/40 gap-4">
                  <div className="flex-1">
                    <h5 className="font-bold text-slate-800">{item.product?.name}</h5>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{t('billing.barcode')}: {item.product?.barcode_number}</p>
                  </div>
                  <div className="flex items-center gap-8 w-full md:w-auto justify-between md:justify-end">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">{t('billing.price')}</span>
                      <span className="font-bold text-slate-700">₹{money(item.unit_price)}</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-slate-400 mb-1">{t('returns.returnQty')}</span>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => handleQuantityChange(item.id, getReturnableQty(item), -1)} className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs w-6">-</button>
                        <span className="font-bold text-slate-800 text-sm w-6 text-center">{returnedQuantities[item.id] || 0}</span>
                        <button type="button" onClick={() => handleQuantityChange(item.id, getReturnableQty(item), 1)} disabled={getReturnableQty(item) === 0} className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs w-6 disabled:opacity-40">+</button>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1">
                        {t('returns.qtyBilled')}: {item.quantity}
                        {alreadyReturnedByProduct[item.product_id] > 0 && ` (left: ${getReturnableQty(item)})`}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <div className="bg-maroon-50 px-4 py-2 rounded-lg text-sm font-bold text-maroon-900">
                {t('returns.totalRefund')}: ₹{totalRefund.toFixed(2)}
              </div>
            </div>

            <div className="mt-6 border-t border-cream-100 pt-6 flex flex-col md:flex-row items-end gap-6">
              <div className="w-full md:flex-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{t('returns.reason')}</label>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('returns.reasonPlaceholder')} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600" />
              </div>
              <button type="button" onClick={handleProcessReturn} disabled={loading} className="w-full md:w-auto bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-3 px-8 rounded-lg shadow-lg hover:shadow-maroon-900/10 transition-all duration-200 flex items-center justify-center gap-2 border border-maroon-700/20 disabled:opacity-50">
                <Undo2 className="w-4 h-4 text-gold-300" />
                <span>{t('returns.processReturn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent returns */}
      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden max-w-4xl">
        <div className="p-5 border-b border-cream-200/60">
          <h3 className="text-base font-bold font-serif text-maroon-950">{t('returns.recentReturns')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="p-3 pl-5">{t('history.billNumber')}</th>
                <th className="p-3">{t('common.date')}</th>
                <th className="p-3">{t('returns.reason')}</th>
                <th className="p-3 text-right">{t('returns.refundAmount')}</th>
              </tr>
            </thead>
            <tbody>
              {recentReturns.length > 0 ? (
                recentReturns.map((r) => (
                  <tr key={r.id} className="border-b border-cream-100/50 text-sm text-slate-600">
                    <td className="p-3 pl-5 font-semibold text-maroon-900">{r.bill?.bill_number || `#${r.bill_id}`}</td>
                    <td className="p-3">{new Date(r.return_date).toLocaleDateString()}</td>
                    <td className="p-3 max-w-[220px] truncate">{r.reason}</td>
                    <td className="p-3 text-right font-bold text-slate-800">₹{money(r.refund_amount)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={4} className="text-center py-8 text-slate-400 text-sm">{t('returns.noReturns')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReturnExchange;
