import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import BarcodeSVG from '../components/BarcodeSVG';
import { Barcode, Printer, Search, Layers } from 'lucide-react';

const BarcodeManagement = () => {
  const { t } = useLang();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [printQuantity, setPrintQuantity] = useState(12);
  const [labelSize, setLabelSize] = useState('standard');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const res = await api.get('/products/');
        setProducts(res.data.filter((p) => p.status === 'Active'));
      } catch (error) {
        console.error('Error loading products', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode_number.toLowerCase().includes(search.toLowerCase())
  );

  const handlePrint = () => window.print();

  return (
    <div className="p-8 space-y-8 bg-cream-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('barcode.title')}</h1>
        <p className="text-slate-500 text-sm mt-1">{t('barcode.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Product selector */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-cream-200/60 flex flex-col h-[600px]">
          <h3 className="text-lg font-bold font-serif text-maroon-950 mb-4 flex items-center gap-2">
            {t('barcode.selectProduct')} <Layers className="w-5 h-5 text-gold-500" />
          </h3>

          <div className="relative mb-4">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder={t('barcode.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-maroon-600 text-sm"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {loading ? (
              <div className="text-center py-8 text-sm text-slate-400">{t('barcode.loadingCatalog')}</div>
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all duration-200 flex flex-col gap-1
                    ${selectedProduct?.id === p.id ? 'border-maroon-600 bg-maroon-50/40 text-maroon-950 font-semibold' : 'border-cream-100 hover:border-gold-300 hover:bg-cream-50/20 text-slate-600'}`}
                >
                  <span className="truncate">{p.name}</span>
                  <div className="flex justify-between items-center text-xs text-slate-400 font-medium">
                    <span>{p.barcode_number}</span>
                    <span className="text-maroon-700 font-semibold">₹{parseFloat(p.selling_price).toFixed(2)}</span>
                  </div>
                </button>
              ))
            ) : (
              <div className="text-center py-8 text-sm text-slate-400">{t('barcode.noProducts')}</div>
            )}
          </div>
        </div>

        {/* Right: Preview & print */}
        <div className="lg:col-span-2 space-y-6">
          {selectedProduct ? (
            <>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-cream-200/60 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{t('barcode.printQuantity')}</label>
                    <input
                      type="number" min="1" max="100"
                      value={printQuantity}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        if (Number.isNaN(raw)) {
                          setPrintQuantity(1);
                        } else {
                          setPrintQuantity(Math.min(100, Math.max(1, raw)));
                        }
                      }}
                      className="w-32 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">{t('barcode.labelSize')}</label>
                    <select
                      value={labelSize}
                      onChange={(e) => setLabelSize(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600"
                    >
                      <option value="standard">{t('barcode.labelStandard')}</option>
                      <option value="mini">{t('barcode.labelMini')}</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={handlePrint}
                  className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-2.5 px-6 rounded-lg shadow-lg hover:shadow-maroon-900/15 transition-all duration-200 border border-maroon-700/20"
                >
                  <Printer className="w-5 h-5 text-gold-300" />
                  <span>{t('barcode.printLabels')}</span>
                </button>
              </div>

              <div className="bg-white p-8 rounded-2xl shadow-sm border border-cream-200/60">
                <h3 className="text-lg font-bold font-serif text-maroon-950 mb-6 border-b border-cream-100 pb-3">{t('barcode.labelSheetPreview')}</h3>

                <div
                  id="print-sheet"
                  className={`grid ${labelSize === 'mini' ? 'grid-cols-3 md:grid-cols-4 gap-3' : 'grid-cols-2 md:grid-cols-3 gap-6'} max-h-[480px] overflow-y-auto p-4 border border-dashed border-cream-300 rounded-xl bg-cream-50/20`}
                >
                  {Array.from({ length: Math.min(100, Math.max(1, printQuantity)) }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`bg-white ${labelSize === 'mini' ? 'p-2 min-h-[104px]' : 'p-3 min-h-[140px]'} border border-slate-200 rounded shadow-sm text-center flex flex-col items-center justify-between relative overflow-hidden`}
                    >
                      <div className={`${labelSize === 'mini' ? 'text-[8px]' : 'text-[10px]'} font-bold text-maroon-900 font-serif leading-tight`}>{t('common.shopName')}</div>
                      <div className={`${labelSize === 'mini' ? 'text-[9px] max-w-[100px]' : 'text-[11px] max-w-[130px]'} font-bold text-slate-800 truncate leading-tight`}>{selectedProduct.name}</div>
                      {labelSize === 'standard' && (
                        <div className="text-[9px] text-slate-500 max-w-[130px] truncate">{selectedProduct.category}</div>
                      )}

                      {/* REAL scannable barcode */}
                      <div className="my-1 flex flex-col items-center">
                        <BarcodeSVG
                          value={selectedProduct.barcode_number}
                          height={labelSize === 'mini' ? 22 : 32}
                          width={labelSize === 'mini' ? 1.0 : 1.3}
                          fontSize={labelSize === 'mini' ? 9 : 11}
                          margin={0}
                        />
                      </div>

                      <div className={`flex justify-between items-center w-full ${labelSize === 'mini' ? 'text-[9px]' : 'text-[10px]'} font-bold border-t border-cream-100 pt-1 text-slate-500`}>
                        <span>{t('barcode.size')}: {selectedProduct.size || 'F'}</span>
                        <span className="text-maroon-900 font-bold">₹{parseFloat(selectedProduct.selling_price).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 p-12 text-center text-slate-400 flex flex-col items-center justify-center h-[600px]">
              <Barcode className="w-16 h-16 text-cream-400 mb-4 animate-bounce" />
              <h3 className="text-lg font-bold font-serif text-slate-500 mb-1">{t('barcode.noProductSelected')}</h3>
              <p className="text-sm text-slate-400 max-w-sm">{t('barcode.noProductSelectedDesc')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BarcodeManagement;
