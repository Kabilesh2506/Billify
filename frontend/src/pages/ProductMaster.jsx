import React, { useState, useEffect, useRef } from 'react';
import api, { getErrorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { Plus, Edit2, Trash2, Search, X, Barcode, Check, AlertCircle, Eye, ChevronDown, RefreshCw } from 'lucide-react';
import BarcodeSVG from '../components/BarcodeSVG';

// Predefined sizes offered in the multi-select (letter + common numeric/kids sizes).
const SIZE_OPTIONS = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '28', '30', '32', '34', '36', '38', '40', '42', '44', '18', '20', '22', '24', '26'];

// Multi-select dropdown for sizes. Value/onChange use a comma-separated string.
const SizeMultiSelect = ({ value, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = (value || '').split(',').map((s) => s.trim()).filter(Boolean);

  useEffect(() => {
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggle = (size) => {
    const set = new Set(selected);
    set.has(size) ? set.delete(size) : set.add(size);
    // keep the order defined in SIZE_OPTIONS
    const ordered = SIZE_OPTIONS.filter((s) => set.has(s));
    onChange(ordered.join(', '));
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm bg-white text-left"
      >
        <span className={selected.length ? 'text-slate-800 truncate' : 'text-slate-400'}>
          {selected.length ? selected.join(', ') : (placeholder || 'Select sizes')}
        </span>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl p-1">
          <div className="grid grid-cols-3 gap-1">
            {SIZE_OPTIONS.map((size) => {
              const on = selected.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggle(size)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-semibold text-left transition-colors
                    ${on ? 'bg-maroon-900 text-gold-300' : 'hover:bg-cream-50 text-slate-600'}`}
                >
                  <span className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${on ? 'bg-gold-400 border-gold-400' : 'border-slate-300'}`}>
                    {on && <Check className="w-2.5 h-2.5 text-maroon-900" />}
                  </span>
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const ProductMaster = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const isAdmin = user?.role === 'Admin';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '', category: '', brand: '', size: '', color: '',
    selling_price: '', barcode_number: '', status: 'Active', stock_quantity: 0,
  });
  const [formError, setFormError] = useState('');

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  useEffect(() => {
    api.get('/categories/').then((r) => setCategories(r.data.map((c) => c.name))).catch(() => setCategories([]));
    api.get('/brands/').then((r) => setBrands(r.data.map((b) => b.name))).catch(() => setBrands([]));
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      const res = await api.get('/products/', { params });
      setProducts(res.data);
    } catch (error) {
      console.error('Error loading products', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const d = setTimeout(fetchProducts, 250);
    return () => clearTimeout(d);
  }, [search, categoryFilter]);

  const handleOpenModal = (product = null) => {
    if (product) {
      setCurrentProduct(product);
      setFormData({
        name: product.name, category: product.category, brand: product.brand || '',
        size: product.size || '', color: product.color || '',
        selling_price: product.selling_price, barcode_number: product.barcode_number,
        status: product.status, stock_quantity: product.stock_quantity,
      });
    } else {
      setCurrentProduct(null);
      setFormData({
        name: '', category: 'Saree', brand: 'Sri Dhanalakshimi', size: 'Free Size', color: '',
        selling_price: '', barcode_number: '',
        status: 'Active', stock_quantity: 50,
      });
    }
    setFormError('');
    setModalOpen(true);
  };

  // Build a barcode/item code from the product NAME + a random suffix.
  const generateBarcode = () => {
    const prefix = (formData.name || formData.category || 'SDS')
      .replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5) || 'SDS';
    const rand = Math.floor(10000 + Math.random() * 90000);
    setFormData((f) => ({ ...f, barcode_number: `${prefix}${rand}` }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    const payload = {
      ...formData,
      selling_price: parseFloat(formData.selling_price) || 0,
      stock_quantity: parseInt(formData.stock_quantity) || 0,
    };
    try {
      if (currentProduct) {
        await api.put(`/products/${currentProduct.id}`, payload);
      } else {
        await api.post('/products/', payload);
      }
      setModalOpen(false);
      fetchProducts();
    } catch (error) {
      setFormError(getErrorMessage(error, 'An error occurred while saving the product.'));
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm(t('products.confirmDeactivate'))) return;
    try {
      await api.delete(`/products/${productId}`);
      fetchProducts();
    } catch (error) {
      alert(getErrorMessage(error));
    }
  };

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('products.title')}</h1>
          <p className="text-slate-500 text-sm mt-1">{t('products.subtitle')}</p>
        </div>
        {isAdmin && (
          <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-2.5 px-5 rounded-lg shadow-lg hover:shadow-maroon-900/20 active:scale-[0.98] transition-all duration-200 border border-maroon-700/20">
            <Plus className="w-5 h-5 text-gold-300" />
            <span>{t('products.addNew')}</span>
          </button>
        )}
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-cream-200/60 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text" placeholder={t('products.searchPlaceholder')} value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-maroon-600 focus:border-transparent transition-all duration-200 text-sm"
          />
        </div>
        <div className="w-full md:w-64">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-full py-2.5 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-maroon-600 focus:border-transparent transition-all duration-200 text-sm bg-white">
            <option value="">{t('products.allCategories')}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4 pl-6">{t('products.barcode')}</th>
                <th className="py-3 px-4">{t('products.productName')}</th>
                <th className="py-3 px-4">{t('products.category')}</th>
                <th className="py-3 px-4">{t('products.brand')}</th>
                <th className="py-3 px-4 text-center">{t('products.size')}</th>
                <th className="py-3 px-4 text-right">{t('products.sellingPrice')}</th>
                <th className="py-3 px-4 text-center">{t('products.stock')}</th>
                <th className="py-3 px-4 text-center">{t('common.status')}</th>
                {isAdmin && <th className="py-3 px-4 pr-6 text-center">{t('common.actions')}</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="text-center py-10">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin"></div>
                      <p className="mt-2 text-xs text-slate-400 font-medium">{t('products.fetching')}</p>
                    </div>
                  </td>
                </tr>
              ) : products.length > 0 ? (
                products.map((prod) => (
                  <tr key={prod.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/20 transition-colors duration-150">
                    <td className="py-2 px-4 pl-6 font-semibold text-slate-700 flex items-center gap-1.5">
                      <Barcode className="w-4 h-4 text-gold-600" />
                      <span>{prod.barcode_number}</span>
                    </td>
                    <td className="py-2 px-4 font-bold text-slate-800">{prod.name}</td>
                    <td className="py-2 px-4">{prod.category}</td>
                    <td className="py-2 px-4">{prod.brand || '-'}</td>
                    <td className="py-2 px-4 text-center text-xs">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{prod.size || 'N/A'}</span>
                    </td>
                    <td className="py-2 px-4 text-right font-bold text-maroon-900">₹{parseFloat(prod.selling_price).toFixed(2)}</td>
                    <td className="py-2 px-4 text-center font-bold">
                      <span className={`px-2.5 py-1 rounded text-xs ${prod.stock_quantity <= 5 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>
                        {prod.stock_quantity} {t('common.pcs')}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${prod.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                        {prod.status === 'Active' ? t('common.active') : t('common.inactive')}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-2 px-4 pr-6 text-center">
                        <div className="flex justify-center gap-2">
                          <button onClick={() => setViewProduct(prod)} title={t('products.view')} className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors duration-150">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleOpenModal(prod)} className="p-1.5 text-slate-400 hover:text-gold-600 rounded-lg hover:bg-gold-50 transition-colors duration-150">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteProduct(prod.id)} className="p-1.5 text-slate-400 hover:text-maroon-700 rounded-lg hover:bg-maroon-50 transition-colors duration-150">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="text-center py-10 text-slate-400">{t('products.noProducts')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-cream-200/80 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-maroon-950 to-maroon-900 text-white p-5 flex justify-between items-center">
              <h2 className="text-xl font-bold font-serif text-gold-300">
                {currentProduct ? t('products.modifyProduct') : t('products.addProduct')}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-maroon-200 hover:text-white p-1 rounded-lg">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-6">
              {formError && (
                <div className="p-4 bg-maroon-50 border-l-4 border-maroon-700 text-maroon-900 rounded-r-lg text-sm flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.productName')} *</label>
                  <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.category')} *</label>
                  <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm bg-white">
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.brand')}</label>
                  <input type="text" list="brand-list" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
                  <datalist id="brand-list">
                    {brands.map((b) => <option key={b} value={b} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.barcodeUnique')} *</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400"><Barcode className="w-4 h-4" /></span>
                      <input type="text" required value={formData.barcode_number} onChange={(e) => setFormData({ ...formData, barcode_number: e.target.value })} placeholder={t('products.barcodePlaceholder')} className="w-full pl-9 pr-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
                    </div>
                    <button type="button" onClick={generateBarcode} title={t('products.generateBarcode')} className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-gold-50 hover:bg-gold-100 text-gold-800 rounded-lg text-xs font-bold transition-colors">
                      <RefreshCw className="w-3.5 h-3.5" /> {t('products.generate')}
                    </button>
                  </div>
                  {formData.barcode_number && (
                    <div className="mt-2 flex justify-center bg-cream-50/40 border border-cream-100 rounded-lg py-2">
                      <BarcodeSVG value={formData.barcode_number} height={36} width={1.2} fontSize={11} margin={0} />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.size')}</label>
                  <SizeMultiSelect
                    value={formData.size}
                    onChange={(val) => setFormData({ ...formData, size: val })}
                    placeholder={t('products.selectSizes')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.sellingPrice')} (₹) *</label>
                  <input type="number" step="0.01" required value={formData.selling_price} onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('products.stockQuantity')} *</label>
                  <input type="number" required value={formData.stock_quantity} onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) || 0 })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{t('common.status')} *</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm bg-white">
                    <option value="Active">{t('common.active')}</option>
                    <option value="Inactive">{t('common.inactive')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 mt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold">{t('common.cancel')}</button>
                <button type="submit" className="px-5 py-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white rounded-lg text-sm font-semibold shadow-lg hover:shadow-maroon-900/10 transition-all duration-200 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{t('products.saveProduct')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View details modal */}
      {viewProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-cream-200/80 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-maroon-950 to-maroon-900 text-white p-5 flex justify-between items-center">
              <h2 className="text-lg font-bold font-serif text-gold-300 flex items-center gap-2">
                <Eye className="w-5 h-5" /> {t('products.viewProduct')}
              </h2>
              <button onClick={() => setViewProduct(null)} className="text-maroon-200 hover:text-white p-1 rounded-lg">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-5">
                <h3 className="text-xl font-bold text-slate-800">{viewProduct.name}</h3>
                <div className="flex items-center gap-1.5 text-sm text-slate-500 font-mono mt-1">
                  <Barcode className="w-4 h-4 text-gold-600" /> {viewProduct.barcode_number}
                </div>
                <div className="mt-3 flex justify-center bg-cream-50/40 border border-cream-100 rounded-lg py-3">
                  <BarcodeSVG value={viewProduct.barcode_number} height={44} width={1.4} fontSize={12} margin={0} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                {[
                  [t('products.category'), viewProduct.category],
                  [t('products.brand'), viewProduct.brand || '-'],
                  [t('products.size'), viewProduct.size || '-'],
                  [t('products.sellingPrice'), `₹${parseFloat(viewProduct.selling_price).toFixed(2)}`],
                  [t('products.stock'), `${viewProduct.stock_quantity} ${t('common.pcs')}`],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5">{label}</div>
                    <div className="font-semibold text-slate-800">{val}</div>
                  </div>
                ))}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5">{t('common.status')}</div>
                  <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${viewProduct.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                    {viewProduct.status === 'Active' ? t('common.active') : t('common.inactive')}
                  </span>
                </div>
                {viewProduct.created_at && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5">{t('users.createdAt')}</div>
                    <div className="font-semibold text-slate-800">{new Date(viewProduct.created_at).toLocaleDateString()}</div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 mt-6">
                {isAdmin && (
                  <button onClick={() => { const p = viewProduct; setViewProduct(null); handleOpenModal(p); }} className="px-5 py-2 bg-gold-50 hover:bg-gold-100 text-gold-800 rounded-lg text-sm font-semibold flex items-center gap-1.5">
                    <Edit2 className="w-4 h-4" /> {t('common.edit')}
                  </button>
                )}
                <button onClick={() => setViewProduct(null)} className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-semibold">{t('common.close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductMaster;
