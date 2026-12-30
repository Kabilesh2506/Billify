import React, { useState, useEffect, useRef } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { beepSuccess, beepError } from '../utils/sound';
import BarcodeSVG from '../components/BarcodeSVG';
import {
  Scan, Search, Trash2, Plus, Minus, CreditCard, Wallet,
  BadgeIndianRupee, Printer, Save, X, AlertCircle, CheckCircle, FileText
} from 'lucide-react';

const Billing = () => {
  const { user } = useAuth();
  const { t } = useLang();

  const [cart, setCart] = useState([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [settings, setSettings] = useState(null);

  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [applyGst, setApplyGst] = useState(true);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [printedBill, setPrintedBill] = useState(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const barcodeRef = useRef(null);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  useEffect(() => {
    barcodeRef.current?.focus();
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.get('/settings/');
      setSettings(res.data);
    } catch (err) {
      console.error('Failed to load settings', err);
    }
  };

  // Debounced live product search against the backend.
  useEffect(() => {
    const delay = setTimeout(async () => {
      if (searchInput.trim().length > 1) {
        try {
          const res = await api.get('/products/', { params: { search: searchInput.trim() } });
          setSearchResults(res.data.filter((p) => p.status === 'Active'));
        } catch {
          setSearchResults([]);
        }
      } else {
        setSearchResults([]);
      }
    }, 250);
    return () => clearTimeout(delay);
  }, [searchInput]);

  // Scan submit -> look up by barcode on the backend.
  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    setError('');
    try {
      const res = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
      addProductToCart(res.data);
    } catch (err) {
      beepError();
      setError(`${t('billing.noProductFound')}: ${code}`);
    }
    setBarcodeInput('');
    barcodeRef.current?.focus();
  };

  const addProductToCart = (product) => {
    const existing = cartRef.current.find((item) => item.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    const stock = Number(product.stock_quantity);

    if (stock <= 0) {
      beepError();
      setError(`${product.name} ${t('billing.outOfStock')}`);
      return;
    }
    if (currentQty + 1 > stock) {
      beepError();
      setError(`${t('billing.onlyInStock', { n: stock })} (${product.name})`);
      return;
    }

    beepSuccess();
    setError('');
    setCart((prev) => {
      const ex = prev.find((i) => i.id === product.id);
      if (ex) {
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          selling_price: parseFloat(product.selling_price),
          barcode_number: product.barcode_number,
          quantity: 1,
          size: product.size,
          color: product.color,
          stock_quantity: stock,
        },
      ];
    });
    setSearchInput('');
    setSearchResults([]);
    barcodeRef.current?.focus();
  };

  const updateQuantity = (id, amount) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + amount;
            if (amount > 0 && newQty > item.stock_quantity) {
              beepError();
              setError(`${t('billing.onlyInStock', { n: item.stock_quantity })} (${item.name})`);
              return item;
            }
            setError('');
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((item) => item.id !== id));

  // Totals (GST is applied on top of the taxable value, matching the shop's config).
  const subtotal = cart.reduce((acc, item) => acc + item.selling_price * item.quantity, 0);
  const gstRate = settings ? parseFloat(settings.default_gst_rate) : 5;
  const resolvedDiscount = discountAmount > 0 ? discountAmount : (subtotal * discountPercent) / 100;
  const taxableAmount = Math.max(0, subtotal - resolvedDiscount);
  const gstAmount = applyGst ? (taxableAmount * gstRate) / 100 : 0;
  const totalAmount = taxableAmount + gstAmount;

  const handleSaveInvoice = async () => {
    if (cart.length === 0) {
      setError(t('billing.emptyCartError'));
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);

    const billItems = cart.map((item) => ({
      product_id: item.id,
      quantity: item.quantity,
      unit_price: item.selling_price,
      discount: 0.0,
      total_price: item.selling_price * item.quantity,
    }));

    try {
      const res = await api.post('/billing/bills', {
        subtotal,
        discount: resolvedDiscount,
        gst_amount: gstAmount,
        total_amount: totalAmount,
        payment_mode: paymentMode,
        customer_name: customerName.trim() || null,
        customer_phone: customerPhone.trim() || null,
        items: billItems,
      });
      setSuccess(t('billing.invoiceSaved'));
      setPrintedBill(res.data);
      setShowPrintModal(true);
      setCart([]);
      setDiscountPercent(0);
      setDiscountAmount(0);
      setCustomerName('');
      setCustomerPhone('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save invoice.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  // Keep focus on the scan field for fast scanning, but DON'T steal focus when the
  // user is deliberately moving to another control (e.g. the product search box).
  const refocusScan = (e) => {
    const next = e?.relatedTarget;
    if (next && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(next.tagName)) {
      return; // user clicked into another field/button — leave focus there
    }
    if (!showPrintModal) {
      setTimeout(() => {
        // Only reclaim focus if nothing else is actively focused.
        const active = document.activeElement;
        if (!active || active === document.body) {
          barcodeRef.current?.focus();
        }
      }, 50);
    }
  };

  return (
    <div className="p-8 bg-cream-50 min-h-screen grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left: Cart */}
      <div className="lg:col-span-2 space-y-6 flex flex-col justify-between">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-cream-200/60 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Barcode scanner */}
            <form onSubmit={handleBarcodeSubmit}>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                <Scan className="w-4 h-4 text-maroon-600" />
                <span>{t('billing.barcodeScanner')}</span>
              </label>
              <div className="relative">
                <input
                  ref={barcodeRef}
                  type="text"
                  placeholder={t('billing.scanPlaceholder')}
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onBlur={refocusScan}
                  autoComplete="off"
                  className="w-full pl-4 pr-12 py-2.5 border-2 border-maroon-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 focus:border-maroon-600 text-sm font-mono"
                />
                <button type="submit" className="absolute right-2 top-2 p-1 text-slate-400 hover:text-maroon-700">
                  <Scan className="w-5 h-5" />
                </button>
              </div>
            </form>

            {/* Manual search */}
            <div className="relative">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                <Search className="w-4 h-4 text-gold-600" />
                <span>{t('billing.productSearch')}</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder={t('billing.searchPlaceholder')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-4 pr-12 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm"
                />
                <span className="absolute right-3 top-3 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
              </div>

              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full bg-white border border-slate-200 mt-1 rounded-lg shadow-xl max-h-80 overflow-y-auto z-40">
                  {searchResults.map((prod) => (
                    <button
                      key={prod.id}
                      onClick={() => addProductToCart(prod)}
                      className="w-full text-left px-4 py-3 hover:bg-cream-50/60 border-b border-cream-100 last:border-b-0 flex justify-between items-center gap-3"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-slate-800 text-sm truncate">{prod.name}</span>
                        <span className="text-xs text-slate-400 font-mono truncate">{t('billing.barcode')}: {prod.barcode_number} · {t('products.stock')}: {prod.stock_quantity}</span>
                      </div>
                      <span className="font-bold text-maroon-900 text-base shrink-0">₹{parseFloat(prod.selling_price).toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="p-3 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-xs flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border-l-4 border-green-600 text-green-800 rounded-r-lg text-xs flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </div>

        {/* Items table */}
        <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 flex-1 min-h-[400px] overflow-hidden flex flex-col justify-between">
          <div className="overflow-y-auto max-h-[480px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="p-4 pl-6">{t('billing.productDetails')}</th>
                  <th className="p-4 text-center">{t('billing.specs')}</th>
                  <th className="p-4 text-right">{t('billing.price')}</th>
                  <th className="p-4 text-center">{t('billing.quantity')}</th>
                  <th className="p-4 text-right">{t('common.total')}</th>
                  <th className="p-4 pr-6 text-center">{t('billing.action')}</th>
                </tr>
              </thead>
              <tbody>
                {cart.length > 0 ? (
                  cart.map((item) => (
                    <tr key={item.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/10">
                      <td className="p-4 pl-6">
                        <div className="font-bold text-slate-800">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{item.barcode_number}</div>
                      </td>
                      <td className="p-4 text-center text-xs">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{item.size || 'F'}</span>
                      </td>
                      <td className="p-4 text-right font-semibold text-slate-700">₹{item.selling_price.toFixed(2)}</td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => updateQuantity(item.id, -1)} className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold text-slate-800 w-6 text-center">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-right font-bold text-maroon-900">₹{(item.selling_price * item.quantity).toFixed(2)}</td>
                      <td className="p-4 pr-6 text-center">
                        <button onClick={() => removeFromCart(item.id)} className="p-1.5 text-slate-400 hover:text-maroon-700 rounded-lg hover:bg-maroon-50 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-20 text-slate-400 font-medium">
                      <Scan className="w-12 h-12 text-cream-300 mx-auto mb-3 animate-pulse" />
                      <span>{t('billing.readyToScan')}</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-cream-50/40 border-t border-cream-200/60 flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wide">
            <span>{t('billing.totalCheckedItems')}</span>
            <span className="text-maroon-900 font-bold text-sm bg-maroon-50 px-3 py-1 rounded-full">
              {cart.reduce((sum, item) => sum + item.quantity, 0)} {t('common.items')}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Checkout */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-cream-200/60 flex flex-col justify-between h-[660px] sticky top-24">
        <div>
          <h3 className="text-lg font-bold font-serif text-maroon-950 mb-4 border-b border-cream-100 pb-3">{t('billing.billSummary')}</h3>

          {/* Optional customer details */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="relative">
              <input
                type="text"
                placeholder={t('billing.customerName')}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600"
              />
            </div>
            <div className="relative">
              <input
                type="tel"
                placeholder={t('billing.customerPhone')}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9+]/g, ''))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center text-sm font-semibold text-slate-600">
              <span>{t('billing.grossSubtotal')}</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{t('billing.discount')}</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <input
                    type="number" placeholder={t('billing.ratePercent')} min="0" max="100"
                    value={discountPercent || ''}
                    disabled={discountAmount > 0}
                    onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600 disabled:opacity-50"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">%</span>
                </div>
                <div className="relative">
                  <input
                    type="number" placeholder={t('billing.amount')} min="0"
                    value={discountAmount || ''}
                    disabled={discountPercent > 0}
                    onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600 disabled:opacity-50"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">₹</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-sm font-semibold text-slate-600">
              <span>{t('billing.taxableValue')}</span>
              <span>₹{taxableAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm font-semibold text-slate-600">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <button
                  type="button"
                  role="switch"
                  aria-checked={applyGst}
                  onClick={() => setApplyGst((v) => !v)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${applyGst ? 'bg-maroon-700' : 'bg-slate-300'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${applyGst ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
                <span>{t('billing.gst')} {applyGst ? `(${gstRate}%)` : `(${t('billing.gstOff')})`}</span>
              </label>
              <span>₹{gstAmount.toFixed(2)}</span>
            </div>

            <hr className="border-cream-100 my-4" />

            <div className="flex justify-between items-center bg-maroon-950 text-white rounded-xl p-4 shadow-inner">
              <span className="text-xs uppercase font-bold tracking-widest text-gold-400">{t('billing.totalPayable')}</span>
              <span className="text-xl font-bold font-serif">₹{totalAmount.toFixed(2)}</span>
            </div>

            <div className="pt-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{t('billing.paymentMode')}</label>
              <div className="grid grid-cols-3 gap-2">
                {['Cash', 'UPI', 'Card'].map((mode) => {
                  const icons = { Cash: BadgeIndianRupee, UPI: Wallet, Card: CreditCard };
                  const labels = { Cash: t('billing.cash'), UPI: t('billing.upi'), Card: t('billing.card') };
                  const ModeIcon = icons[mode];
                  return (
                    <button
                      key={mode}
                      onClick={() => setPaymentMode(mode)}
                      className={`flex flex-col items-center justify-center py-2.5 rounded-xl border text-xs font-bold transition-all duration-200
                        ${paymentMode === mode ? 'bg-maroon-900 border-maroon-950 text-gold-400' : 'border-slate-200 text-slate-600 hover:bg-cream-50/50 hover:border-gold-300'}`}
                    >
                      <ModeIcon className="w-5 h-5 mb-1" />
                      <span>{labels[mode]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleSaveInvoice}
          disabled={loading || cart.length === 0}
          className="w-full mt-6 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-3.5 rounded-xl shadow-lg hover:shadow-maroon-900/20 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 border border-maroon-700/20 disabled:opacity-50"
        >
          <Save className="w-5 h-5 text-gold-300" />
          <span>{loading ? t('billing.saving') : t('billing.saveAndPrint')}</span>
        </button>
      </div>

      {/* Thermal receipt modal */}
      {showPrintModal && printedBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl border border-cream-200/80 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="bg-maroon-950 text-white p-4 flex justify-between items-center border-b border-maroon-800">
              <h2 className="text-sm font-bold font-serif text-gold-400 flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>{t('billing.invoiceGenerated')}</span>
              </h2>
              <button onClick={() => { setShowPrintModal(false); barcodeRef.current?.focus(); }} className="text-maroon-200 hover:text-white p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-white flex justify-center">
              <div id="thermal-invoice" className="w-[80mm] p-2 bg-white text-black font-mono text-[11px] leading-relaxed">
                <div className="text-center font-bold text-sm uppercase mb-1">{settings?.shop_name}</div>
                {settings?.receipt_header_msg && (
                  <div className="text-center text-[9px] italic mb-1">{settings.receipt_header_msg}</div>
                )}
                <div className="text-center text-[10px] mb-2">{settings?.address}</div>
                <div className="text-center text-[10px] mb-1">Phone: {settings?.phone}</div>
                <div className="text-center text-[10px] mb-2">GSTIN: {settings?.gst_number}</div>

                <div className="border-t border-dashed border-black my-2"></div>

                <div className="flex justify-between">
                  <span>{t('billing.bill')}: {printedBill.bill_number}</span>
                  <span>{new Date(printedBill.created_at).toLocaleDateString()}</span>
                </div>
                <div>{t('dashboard.cashier')}: {printedBill.user?.full_name}</div>
                {printedBill.customer_name && (
                  <div>{t('billing.customer')}: {printedBill.customer_name}</div>
                )}
                {printedBill.customer_phone && (
                  <div>{t('billing.phone')}: {printedBill.customer_phone}</div>
                )}

                <div className="border-t border-dashed border-black my-2"></div>

                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span className="w-32 truncate">{t('billing.itemName')}</span>
                    <span className="w-8 text-center">{t('billing.qty')}</span>
                    <span className="w-12 text-right">{t('billing.price')}</span>
                    <span className="w-14 text-right">{t('common.total')}</span>
                  </div>
                  {printedBill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="w-32 truncate">{item.product?.name}</span>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <span className="w-12 text-right">{parseFloat(item.unit_price).toFixed(0)}</span>
                      <span className="w-14 text-right">{parseFloat(item.total_price).toFixed(0)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-dashed border-black my-2"></div>

                <div className="space-y-0.5 text-[10px]">
                  <div className="flex justify-between">
                    <span>{t('billing.subtotal')}</span>
                    <span>₹{parseFloat(printedBill.subtotal).toFixed(2)}</span>
                  </div>
                  {parseFloat(printedBill.discount) > 0 && (
                    <div className="flex justify-between">
                      <span>{t('billing.discount')}</span>
                      <span>-₹{parseFloat(printedBill.discount).toFixed(2)}</span>
                    </div>
                  )}
                  {parseFloat(printedBill.gst_amount) > 0 && (
                    <div className="flex justify-between">
                      <span>CGST/SGST ({gstRate}%)</span>
                      <span>₹{parseFloat(printedBill.gst_amount).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-xs pt-1 border-t border-dotted border-black">
                    <span>{t('billing.netAmount')}</span>
                    <span>₹{parseFloat(printedBill.total_amount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-black my-2"></div>

                <div className="text-center font-bold">{t('billing.payment')}: {printedBill.payment_mode}</div>

                {/* Scannable bill-number barcode for quick returns/lookup */}
                <div className="flex justify-center mt-2">
                  <BarcodeSVG value={printedBill.bill_number} height={32} width={1.1} fontSize={9} margin={0} />
                </div>

                <div className="text-center text-[9px] mt-2 italic">{settings?.receipt_footer_msg}</div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-cream-50 flex gap-3">
              <button onClick={() => { setShowPrintModal(false); barcodeRef.current?.focus(); }} className="flex-1 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold text-center">
                {t('billing.closeWindow')}
              </button>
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

export default Billing;
