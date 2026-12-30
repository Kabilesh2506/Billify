import React, { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import {
  PackagePlus, PackageMinus, SlidersHorizontal, Search, AlertTriangle,
  History, AlertCircle, CheckCircle, ArrowUpCircle, ArrowDownCircle,
  Boxes, PackageX, Pencil, X,
} from 'lucide-react';

const LOW_THRESHOLD = 10;

const typeStyles = {
  Opening: 'bg-slate-100 text-slate-600',
  Purchase: 'bg-green-50 text-green-700',
  Sale: 'bg-blue-50 text-blue-700',
  Return: 'bg-purple-50 text-purple-700',
  Adjustment: 'bg-amber-50 text-amber-700',
  Damage: 'bg-red-50 text-red-700',
};

const StockManagement = () => {
  const { t } = useLang();

  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState('');

  // Update modal state
  const [modalProduct, setModalProduct] = useState(null);
  const [changeType, setChangeType] = useState('Purchase');
  const [direction, setDirection] = useState('in');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');

  const [movements, setMovements] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [loadingLedger, setLoadingLedger] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      // /stock/summary returns available stock + total units gone out per product
      const res = await api.get('/stock/summary');
      setProducts(res.data);
    } catch {
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadLedger = async () => {
    setLoadingLedger(true);
    try {
      const params = { limit: 200 };
      if (typeFilter) params.change_type = typeFilter;
      const res = await api.get('/stock/movements', { params });
      setMovements(res.data);
    } catch {
      setMovements([]);
    } finally {
      setLoadingLedger(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);
  useEffect(() => { loadLedger(); }, [typeFilter]);

  const q = query.trim().toLowerCase();
  const filteredProducts = q.length > 0
    ? products.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.barcode_number.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q))
    : products;

  const totalItems = products.length;
  const outOfStockCount = products.filter((p) => Number(p.stock_available) <= 0).length;
  const lowStockCount = products.filter((p) => {
    const s = Number(p.stock_available);
    return s > 0 && s <= LOW_THRESHOLD;
  }).length;

  const statusBadge = (stock) => {
    const s = Number(stock);
    if (s <= 0) return { label: t('stock.statusOut'), cls: 'bg-red-100 text-red-700' };
    if (s <= LOW_THRESHOLD) return { label: t('stock.statusLow'), cls: 'bg-amber-100 text-amber-700' };
    return { label: t('stock.statusInStock'), cls: 'bg-green-100 text-green-700' };
  };

  const openUpdate = (p) => {
    // map summary field to the name the modal expects for current stock display
    setModalProduct({ ...p, stock_quantity: p.stock_available });
    setChangeType('Purchase');
    setDirection('in');
    setQuantity(1);
    setReason('');
    setReference('');
    setError('');
    setSuccess('');
  };

  const closeUpdate = () => setModalProduct(null);

  const handleRecord = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!modalProduct) return;
    setSaving(true);
    try {
      await api.post('/stock/adjust', {
        product_id: modalProduct.id,
        change_type: changeType,
        quantity: Math.abs(parseInt(quantity) || 0),
        direction,
        reason,
        reference,
      });
      setSuccess(t('stock.recordSuccess'));
      await Promise.all([loadProducts(), loadLedger()]);
      closeUpdate();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to record stock movement.'));
    } finally {
      setSaving(false);
    }
  };

  const typeLabel = (ct) => t(`stock.type${ct}`);

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('stock.title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t('stock.subtitle')}</p>
      </div>

      {success && !modalProduct && (
        <div className="p-3 bg-green-50 border-l-4 border-green-600 text-green-800 rounded-r-lg text-xs flex items-center gap-1.5">
          <CheckCircle className="w-4 h-4 shrink-0" /><span>{success}</span>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cream-200/60 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-maroon-50 text-maroon-700"><Boxes className="w-6 h-6" /></div>
          <div>
            <p className="text-xs uppercase font-bold tracking-wider text-slate-400">{t('stock.totalItems')}</p>
            <p className="text-2xl font-bold text-slate-800">{totalItems}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cream-200/60 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600"><AlertTriangle className="w-6 h-6" /></div>
          <div>
            <p className="text-xs uppercase font-bold tracking-wider text-slate-400">{t('stock.lowStockCount')}</p>
            <p className="text-2xl font-bold text-slate-800">{lowStockCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-cream-200/60 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-red-50 text-red-600"><PackageX className="w-6 h-6" /></div>
          <div>
            <p className="text-xs uppercase font-bold tracking-wider text-slate-400">{t('stock.outOfStockCount')}</p>
            <p className="text-2xl font-bold text-slate-800">{outOfStockCount}</p>
          </div>
        </div>
      </div>

      {/* Inventory list */}
      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
        <div className="p-5 border-b border-cream-200/60 flex flex-col md:flex-row justify-between md:items-center gap-3">
          <div>
            <h3 className="text-lg font-bold font-serif text-maroon-950 flex items-center gap-2"><Boxes className="w-5 h-5 text-gold-500" /> {t('stock.inventory')}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{t('stock.inventorySub')}</p>
          </div>
          <div className="relative w-full md:w-80">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400"><Search className="w-4 h-4" /></span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('stock.searchByCode')}
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4 pl-6">{t('stock.itemCode')}</th>
                <th className="py-3 px-4">{t('stock.product')}</th>
                <th className="py-3 px-4">{t('products.category')}</th>
                <th className="py-3 px-4 text-center">{t('stock.available')}</th>
                <th className="py-3 px-4 text-center">{t('stock.stockOut')}</th>
                <th className="py-3 px-4 text-center">{t('common.status')}</th>
                <th className="py-3 px-4 pr-6 text-center">{t('stock.update')}</th>
              </tr>
            </thead>
            <tbody>
              {loadingProducts ? (
                <tr><td colSpan={7} className="text-center py-12">
                  <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin mx-auto"></div>
                </td></tr>
              ) : filteredProducts.length > 0 ? (
                filteredProducts.map((p) => {
                  const badge = statusBadge(p.stock_available);
                  return (
                    <tr key={p.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/20">
                      <td className="py-2 px-4 pl-6 font-mono text-xs text-slate-700">{p.barcode_number}</td>
                      <td className="py-2 px-4">
                        <div className="font-bold text-slate-800">{p.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {p.size || 'F'}
                        </div>
                      </td>
                      <td className="py-2 px-4 text-slate-600">{p.category}</td>
                      <td className="py-2 px-4 text-center font-bold text-green-700">{p.stock_available}</td>
                      <td className="py-2 px-4 text-center font-bold text-maroon-700">{p.stock_out}</td>
                      <td className="py-2 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${badge.cls}`}>{badge.label}</span>
                      </td>
                      <td className="py-2 px-4 pr-6 text-center">
                        <button
                          onClick={() => openUpdate(p)}
                          title={t('stock.updateStockFor')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-maroon-50 text-maroon-800 hover:bg-maroon-100 text-xs font-semibold transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" /> {t('stock.update')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">{t('stock.noProducts')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock ledger */}
      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
        <div className="p-5 border-b border-cream-200/60 flex flex-col md:flex-row justify-between md:items-center gap-3">
          <div>
            <h3 className="text-lg font-bold font-serif text-maroon-950 flex items-center gap-2"><History className="w-5 h-5 text-gold-500" /> {t('stock.ledger')}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{t('stock.ledgerSub')}</p>
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600 w-full md:w-56">
            <option value="">{t('stock.allTypes')}</option>
            {['Opening', 'Purchase', 'Sale', 'Return', 'Adjustment', 'Damage'].map((ct) => (
              <option key={ct} value={ct}>{typeLabel(ct)}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4 pl-6">{t('common.date')}</th>
                <th className="py-3 px-4">{t('stock.product')}</th>
                <th className="py-3 px-4 text-center">{t('stock.type')}</th>
                <th className="py-3 px-4 text-center">{t('stock.change')}</th>
                <th className="py-3 px-4 text-center">{t('stock.before')}</th>
                <th className="py-3 px-4 text-center">{t('stock.after')}</th>
                <th className="py-3 px-4">{t('stock.reason')}</th>
                <th className="py-3 px-4 pr-6">{t('stock.by')}</th>
              </tr>
            </thead>
            <tbody>
              {loadingLedger ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin mx-auto"></div>
                  <p className="mt-2 text-xs text-slate-400">{t('stock.loading')}</p>
                </td></tr>
              ) : movements.length > 0 ? (
                movements.map((m) => (
                  <tr key={m.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/20">
                    <td className="py-2 px-4 pl-6 text-xs">
                      <div>{new Date(m.created_at).toLocaleDateString()}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td className="py-2 px-4">
                      <div className="font-semibold text-slate-800">{m.product?.name || `#${m.product_id}`}</div>
                      <div className="text-[10px] font-mono text-slate-400">{m.product?.barcode_number}</div>
                    </td>
                    <td className="py-2 px-4 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${typeStyles[m.change_type] || 'bg-slate-100 text-slate-600'}`}>{typeLabel(m.change_type)}</span>
                    </td>
                    <td className={`py-2 px-4 text-center font-bold ${m.quantity_change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {m.quantity_change >= 0 ? '+' : ''}{m.quantity_change}
                    </td>
                    <td className="py-2 px-4 text-center text-slate-500">{m.stock_before}</td>
                    <td className="py-2 px-4 text-center font-semibold text-slate-800">{m.stock_after}</td>
                    <td className="py-2 px-4 text-xs text-slate-500 max-w-[180px] truncate">{m.reason}{m.reference ? ` · ${m.reference}` : ''}</td>
                    <td className="py-2 px-4 pr-6 text-xs text-slate-500">{m.user?.full_name || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={8} className="text-center py-12 text-slate-400">{t('stock.noMovements')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Stock modal */}
      {modalProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-cream-200/80 flex flex-col max-h-[92vh]">
            <div className="bg-maroon-950 text-white p-4 flex justify-between items-center">
              <h2 className="text-sm font-bold font-serif text-gold-400 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4" /> {t('stock.updateStockFor')}
              </h2>
              <button onClick={closeUpdate} className="text-maroon-200 hover:text-white p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleRecord} className="p-5 space-y-4 overflow-y-auto">
              {/* Product summary */}
              <div className="flex items-center justify-between p-3 rounded-lg border-2 border-maroon-200 bg-maroon-50/30">
                <div>
                  <div className="font-bold text-sm text-slate-800">{modalProduct.name}</div>
                  <div className="text-[10px] font-mono text-slate-400">{modalProduct.barcode_number}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase">{t('stock.currentStock')}</div>
                  <div className="font-bold text-maroon-900">{modalProduct.stock_quantity}</div>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" /><span>{error}</span>
                </div>
              )}

              {/* Movement type */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('stock.movementType')}</label>
                <select value={changeType} onChange={(e) => setChangeType(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600">
                  <option value="Purchase">{t('stock.purchase')}</option>
                  <option value="Damage">{t('stock.damage')}</option>
                  <option value="Adjustment">{t('stock.adjustment')}</option>
                </select>
              </div>

              {/* Direction (only for Adjustment) */}
              {changeType === 'Adjustment' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('stock.direction')}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setDirection('in')} className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold ${direction === 'in' ? 'bg-green-600 text-white border-green-600' : 'border-slate-200 text-slate-600'}`}>
                      <ArrowUpCircle className="w-4 h-4" /> {t('stock.dirIn')}
                    </button>
                    <button type="button" onClick={() => setDirection('out')} className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-bold ${direction === 'out' ? 'bg-red-600 text-white border-red-600' : 'border-slate-200 text-slate-600'}`}>
                      <ArrowDownCircle className="w-4 h-4" /> {t('stock.dirOut')}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('stock.quantity')}</label>
                <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('stock.reason')}</label>
                <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('stock.reasonPlaceholder')} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">{t('stock.reference')}</label>
                <input type="text" value={reference} onChange={(e) => setReference(e.target.value)} placeholder={t('stock.referencePlaceholder')} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeUpdate} className="flex-1 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-sm font-semibold">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={saving} className="flex-1 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-2.5 rounded-lg shadow-lg transition-all duration-200 flex items-center justify-center gap-2 border border-maroon-700/20 disabled:opacity-50">
                  {changeType === 'Damage' || (changeType === 'Adjustment' && direction === 'out')
                    ? <PackageMinus className="w-5 h-5 text-gold-300" />
                    : <PackagePlus className="w-5 h-5 text-gold-300" />}
                  <span>{t('stock.record')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockManagement;
