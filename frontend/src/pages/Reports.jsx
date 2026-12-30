import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, FileText, Calendar, Coins, Package, TrendingUp, Eye, X } from 'lucide-react';

const num = (v) => parseFloat(v || 0).toFixed(2);
const todayStr = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local

const Reports = () => {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState('daily');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Daily Sales (all sales for a day, with payment-mode filter)
  const [salesDate, setSalesDate] = useState(todayStr());
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [bills, setBills] = useState([]);

  // Monthly Sales year filter
  const [yearFilter, setYearFilter] = useState('All');

  // Bill details modal (Daily Sales view)
  const [viewBill, setViewBill] = useState(null);

  const endpoints = {
    monthly: '/reports/monthly',
    products: '/reports/products',
    payments: '/reports/payments',
  };

  const generateReport = async (tab) => {
    setLoading(true);
    try {
      const res = await api.get(endpoints[tab]);
      setReportData(res.data);
    } catch (error) {
      console.error('Failed to load report', error);
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDailySales = async (date) => {
    setLoading(true);
    try {
      const res = await api.get('/billing/bills', { params: { start_date: date, end_date: date } });
      setBills(res.data);
    } catch (error) {
      console.error('Failed to load sales', error);
      setBills([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'daily') {
      loadDailySales(salesDate);
    } else {
      generateReport(activeTab);
    }
  }, [activeTab, salesDate]);

  const itemCount = (b) => (b.items || []).reduce((s, it) => s + (it.quantity || 0), 0);

  const filteredBills = paymentFilter === 'All'
    ? bills
    : bills.filter((b) => b.payment_mode === paymentFilter);

  const salesTotal = filteredBills.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
  const salesCount = filteredBills.length;

  const handleExportExcel = () => {
    let rows = [];
    if (activeTab === 'daily') {
      rows = filteredBills.map((b) => ({
        Date: new Date(b.created_at).toLocaleString(),
        Bill: b.bill_number,
        Customer: b.customer_name || '-',
        Payment: b.payment_mode,
        Items: itemCount(b),
        Total: parseFloat(b.total_amount || 0),
      }));
    } else {
      rows = reportData;
    }
    if (rows.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `${activeTab}_report`);
    XLSX.writeFile(workbook, `Billify_${activeTab}_report.xlsx`);
  };

  const handlePrintPDF = () => window.print();

  const tabs = [
    { id: 'daily', name: t('reports.daily'), icon: Calendar },
    { id: 'monthly', name: t('reports.monthly'), icon: TrendingUp },
    { id: 'products', name: t('reports.products'), icon: Package },
    { id: 'payments', name: t('reports.payments'), icon: Coins },
  ];

  const payModeBadge = (mode) => (
    <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold
      ${mode === 'Cash' ? 'bg-green-50 text-green-700' : ''}
      ${mode === 'UPI' ? 'bg-blue-50 text-blue-700' : ''}
      ${mode === 'Card' ? 'bg-orange-50 text-orange-700' : ''}`}>
      {mode}
    </span>
  );

  return (
    <div className="p-8 space-y-6 bg-cream-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-maroon-950">{t('reports.title')}</h1>
          <p className="text-slate-500 text-sm mt-1">{t('reports.subtitle')}</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button onClick={handleExportExcel} className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg text-sm shadow-sm transition-all duration-200">
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
            <span>{t('reports.exportExcel')}</span>
          </button>
          <button onClick={handlePrintPDF} className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-gradient-to-r from-maroon-900 to-maroon-700 hover:from-maroon-800 hover:to-maroon-650 text-white font-semibold py-2 px-4 rounded-lg text-sm shadow-lg hover:shadow-maroon-900/10 transition-all duration-200 border border-maroon-700/20">
            <FileText className="w-4 h-4 text-gold-300" />
            <span>{t('common.print')}</span>
          </button>
        </div>
      </div>

      <div className="flex border-b border-cream-200 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-6 py-3 border-b-2 font-semibold text-sm whitespace-nowrap transition-all duration-200 ${activeTab === tab.id ? 'border-maroon-800 text-maroon-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'daily' ? (
        <div className="space-y-4" id="printable-report-area">
          {/* Date + payment filter */}
          <div className="flex flex-col md:flex-row md:items-center gap-3 bg-white rounded-2xl shadow-sm border border-cream-200/60 p-4">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('reports.selectDate')}</label>
              <input
                type="date"
                value={salesDate}
                max={todayStr()}
                onChange={(e) => setSalesDate(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-maroon-600"
              />
              <button onClick={() => setSalesDate(todayStr())} className="px-3 py-2 text-xs font-semibold text-maroon-800 bg-maroon-50 hover:bg-maroon-100 rounded-lg">
                {t('reports.today')}
              </button>
            </div>
            <div className="flex items-center gap-2 md:ml-auto">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('reports.paymentMode')}</span>
              {['All', 'Cash', 'UPI', 'Card'].map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentFilter(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all
                    ${paymentFilter === m ? 'bg-maroon-900 text-gold-300 border-maroon-900' : 'border-slate-200 text-slate-600 hover:bg-cream-50'}`}
                >
                  {m === 'All' ? t('common.all') : m === 'Cash' ? t('billing.cash') : m === 'UPI' ? t('billing.upi') : t('billing.card')}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="text-center py-16">
                  <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin mx-auto"></div>
                  <p className="mt-2 text-xs text-slate-400 font-medium">{t('reports.loading')}</p>
                </div>
              ) : filteredBills.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 pl-6">{t('common.serialNo')}</th>
                      <th className="py-3 px-4">{t('billing.customer')}</th>
                      <th className="py-3 px-4">{t('reports.billNo')}</th>
                      <th className="py-3 px-4">{t('common.time')}</th>
                      <th className="py-3 px-4 text-center">{t('reports.paymentMode')}</th>
                      <th className="py-3 px-4 text-center">{t('common.items')}</th>
                      <th className="py-3 px-4 text-right">{t('common.total')}</th>
                      <th className="py-3 px-4 pr-6 text-center">{t('history.view')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBills.map((b, i) => (
                      <tr key={b.id} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/10">
                        <td className="py-2 px-4 pl-6 text-slate-500">{i + 1}</td>
                        <td className="py-2 px-4">{b.customer_name || <span className="text-slate-300">—</span>}</td>
                        <td className="py-2 px-4 font-mono text-xs text-slate-700">{b.bill_number}</td>
                        <td className="py-2 px-4 text-xs">{new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="py-2 px-4 text-center">{payModeBadge(b.payment_mode)}</td>
                        <td className="py-2 px-4 text-center">{itemCount(b)}</td>
                        <td className="py-2 px-4 text-right font-bold text-slate-800">₹{num(b.total_amount)}</td>
                        <td className="py-2 px-4 pr-6 text-center">
                          <button onClick={() => setViewBill(b)} title={t('history.view')} className="inline-flex items-center justify-center p-1.5 text-maroon-700 hover:text-maroon-900 bg-maroon-50 hover:bg-maroon-100/60 rounded-lg transition-colors">
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-maroon-950 text-white font-bold">
                      <td className="py-3 px-4 pl-6 text-xs uppercase tracking-widest text-gold-400" colSpan={5}>
                        {t('reports.grandTotal')} · {salesCount} {t('reports.bills')}
                      </td>
                      <td className="py-3 px-4"></td>
                      <td className="py-3 px-4 text-right text-lg font-serif">₹{num(salesTotal)}</td>
                      <td className="py-3 px-4"></td>
                    </tr>
                  </tfoot>
                </table>
              ) : (
                <div className="text-center py-16 text-slate-400">{t('reports.noSales')}</div>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div id="printable-report-area" className="space-y-4">
      {activeTab === 'monthly' && !loading && reportData.length > 0 && (
        <div className="flex items-center gap-2 bg-white rounded-2xl shadow-sm border border-cream-200/60 p-4">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('reports.year')}</label>
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-maroon-600">
            <option value="All">{t('common.all')}</option>
            {[...new Set(reportData.map((d) => String(d.month).slice(0, 4)))].sort().reverse().map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      )}
      <div className="bg-white rounded-2xl shadow-sm border border-cream-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-16">
              <div className="w-8 h-8 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin mx-auto"></div>
              <p className="mt-2 text-xs text-slate-400 font-medium">{t('reports.loading')}</p>
            </div>
          ) : reportData.length > 0 ? (
            <table className="w-full text-left border-collapse">
              {activeTab === 'monthly' && (() => {
                const rows = yearFilter === 'All' ? reportData : reportData.filter((d) => String(d.month).slice(0, 4) === yearFilter);
                const tot = rows.reduce((a, d) => ({
                  bills: a.bills + Number(d.total_bills || 0),
                  discount: a.discount + parseFloat(d.total_discount || 0),
                  gst: a.gst + parseFloat(d.total_gst || 0),
                  sales: a.sales + parseFloat(d.total_sales || 0),
                }), { bills: 0, discount: 0, gst: 0, sales: 0 });
                return (
                <>
                  <thead>
                    <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 pl-6">{t('reports.month')}</th>
                      <th className="py-3 px-4 text-center">{t('reports.totalBills')}</th>
                      <th className="py-3 px-4 text-right">{t('reports.totalDiscount')}</th>
                      <th className="py-3 px-4 text-right">{t('reports.totalGst')}</th>
                      <th className="py-3 px-4 text-right pr-6">{t('reports.totalSales')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((d, idx) => (
                      <tr key={idx} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/10">
                        <td className="py-2 px-4 pl-6 font-semibold text-slate-800">{d.month}</td>
                        <td className="py-2 px-4 text-center">{d.total_bills}</td>
                        <td className="py-2 px-4 text-right text-maroon-700">-₹{num(d.total_discount)}</td>
                        <td className="py-2 px-4 text-right">₹{num(d.total_gst)}</td>
                        <td className="py-2 px-4 text-right pr-6 font-bold text-slate-700">₹{num(d.total_sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-maroon-950 text-white font-bold">
                      <td className="py-3 px-4 pl-6 text-xs uppercase tracking-widest text-gold-400">{t('reports.grandTotal')}</td>
                      <td className="py-3 px-4 text-center">{tot.bills}</td>
                      <td className="py-3 px-4 text-right text-gold-200">-₹{num(tot.discount)}</td>
                      <td className="py-3 px-4 text-right">₹{num(tot.gst)}</td>
                      <td className="py-3 px-4 text-right pr-6 text-lg font-serif">₹{num(tot.sales)}</td>
                    </tr>
                  </tfoot>
                </>
                );
              })()}

              {activeTab === 'products' && (
                <>
                  <thead>
                    <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 pl-6">{t('reports.productName')}</th>
                      <th className="py-3 px-4">{t('reports.category')}</th>
                      <th className="py-3 px-4 text-center">{t('reports.barcode')}</th>
                      <th className="py-3 px-4 text-center">{t('reports.qtySold')}</th>
                      <th className="py-3 px-4 text-right pr-6">{t('reports.revenue')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((d, idx) => (
                      <tr key={idx} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/10">
                        <td className="py-2 px-4 pl-6 font-bold text-slate-800">{d.product_name}</td>
                        <td className="py-2 px-4">{d.category}</td>
                        <td className="py-2 px-4 text-center font-mono text-xs">{d.barcode}</td>
                        <td className="py-2 px-4 text-center font-semibold text-slate-800">{d.quantity_sold} {t('common.pcs')}</td>
                        <td className="py-2 px-4 text-right pr-6 font-bold text-maroon-900">₹{num(d.total_revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}

              {activeTab === 'payments' && (
                <>
                  <thead>
                    <tr className="bg-cream-100/30 border-b border-cream-200/60 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 pl-6">{t('reports.paymentMode')}</th>
                      <th className="py-3 px-4 text-center">{t('reports.totalBills')}</th>
                      <th className="py-3 px-4 text-right pr-6">{t('reports.totalSales')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((d, idx) => (
                      <tr key={idx} className="border-b border-cream-100/50 text-sm text-slate-600 hover:bg-cream-50/10">
                        <td className="py-2 px-4 pl-6">{payModeBadge(d.payment_mode)}</td>
                        <td className="py-2 px-4 text-center font-semibold">{d.total_bills}</td>
                        <td className="py-2 px-4 text-right pr-6 font-bold text-slate-700">₹{num(d.total_sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </>
              )}
            </table>
          ) : (
            <div className="text-center py-16 text-slate-400">{t('reports.noData')}</div>
          )}
        </div>
      </div>
      </div>
      )}

      {/* Bill details modal */}
      {viewBill && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-cream-200/80 flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-maroon-950 to-maroon-900 text-white p-5 flex justify-between items-center">
              <h2 className="text-base font-bold font-serif text-gold-300 flex items-center gap-2">
                <FileText className="w-5 h-5" /> {viewBill.bill_number}
              </h2>
              <button onClick={() => setViewBill(null)} className="text-maroon-200 hover:text-white p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex justify-between text-xs text-slate-500">
                <span>{new Date(viewBill.created_at).toLocaleString()}</span>
                {payModeBadge(viewBill.payment_mode)}
              </div>
              {(viewBill.customer_name || viewBill.customer_phone) && (
                <div className="text-sm text-slate-700 bg-cream-50/50 rounded-lg p-3">
                  <span className="font-semibold">{viewBill.customer_name || '-'}</span>
                  {viewBill.customer_phone && <span className="text-slate-400"> · {viewBill.customer_phone}</span>}
                </div>
              )}
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 text-xs border-b border-cream-100">
                    <th className="text-left py-1.5">{t('billing.itemName')}</th>
                    <th className="text-center py-1.5">{t('billing.qty')}</th>
                    <th className="text-right py-1.5">{t('billing.price')}</th>
                    <th className="text-right py-1.5">{t('common.total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(viewBill.items || []).map((it, idx) => (
                    <tr key={idx} className="border-b border-cream-50">
                      <td className="py-1.5 text-slate-700">{it.product?.name || `#${it.product_id}`}</td>
                      <td className="py-1.5 text-center">{it.quantity}</td>
                      <td className="py-1.5 text-right">₹{num(it.unit_price)}</td>
                      <td className="py-1.5 text-right font-semibold">₹{num(it.total_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="space-y-1 text-sm border-t border-cream-100 pt-3">
                <div className="flex justify-between text-slate-500"><span>{t('billing.subtotal')}</span><span>₹{num(viewBill.subtotal)}</span></div>
                {parseFloat(viewBill.discount) > 0 && <div className="flex justify-between text-maroon-700"><span>{t('billing.discount')}</span><span>-₹{num(viewBill.discount)}</span></div>}
                {parseFloat(viewBill.gst_amount) > 0 && <div className="flex justify-between text-slate-500"><span>{t('billing.gst')}</span><span>₹{num(viewBill.gst_amount)}</span></div>}
                <div className="flex justify-between font-bold text-maroon-900 text-base pt-1 border-t border-cream-100"><span>{t('billing.netAmount')}</span><span>₹{num(viewBill.total_amount)}</span></div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-cream-50">
              <button onClick={() => setViewBill(null)} className="w-full py-2 bg-maroon-900 hover:bg-maroon-800 text-white rounded-lg text-sm font-semibold">{t('common.close')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
