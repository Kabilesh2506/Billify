import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useLang } from '../i18n/LanguageContext';
import {
  TrendingUp,
  Receipt,
  BadgeIndianRupee,
  ShoppingBag,
  Clock,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Register ChartJS modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Dashboard = () => {
  const { t } = useLang();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      try {
        const res = await api.get('/dashboard/stats');
        setStats(res.data);
      } catch (error) {
        console.error('Failed to load dashboard stats', error);
        setStats({
          today_sales: 0, today_bills: 0, all_time_revenue: 0,
          recent_transactions: [], top_selling_products: [], chart_data: [],
        });
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-cream-50">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 border-4 border-maroon-700 border-t-gold-500 rounded-full animate-spin"></div>
          <p className="mt-3 text-sm text-slate-500 font-medium">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  // Chart data setup
  const lineChartData = {
    labels: stats.chart_data.map(d => d.day),
    datasets: [
      {
        fill: true,
        label: t('dashboard.dailyRevenue'),
        data: stats.chart_data.map(d => d.sales),
        borderColor: '#7A1C2E',
        backgroundColor: 'rgba(122, 28, 46, 0.08)',
        tension: 0.4,
        pointBackgroundColor: '#C5A059',
        pointBorderColor: '#fff',
        pointHoverRadius: 6,
        borderWidth: 2.5,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#3c0a16',
        titleFont: { family: 'Outfit', size: 13 },
        bodyFont: { family: 'Outfit', size: 12 },
        callbacks: {
          label: (context) => ` ₹${context.raw.toLocaleString('en-IN')}`,
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Outfit', size: 11 } }
      },
      y: {
        beginAtZero: true,
        suggestedMax: 1000,
        grid: { color: 'rgba(0,0,0,0.04)' },
        ticks: {
          font: { family: 'Outfit', size: 11 },
          callback: (value) => `₹${Number(value).toLocaleString('en-IN')}`
        }
      }
    }
  };

  return (
    <div className="p-4 md:p-5 space-y-4 bg-cream-50 min-h-[calc(100vh-3.5rem)]">
      {/* Compact Page Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h1 className="text-2xl font-bold font-serif text-maroon-950 flex items-center gap-2 leading-tight">
            {t('dashboard.title')} <Sparkles className="w-5 h-5 text-gold-500 animate-spin" style={{ animationDuration: '6s' }} />
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">{t('dashboard.subtitle')}</p>
        </div>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Today's Sales */}
        <div className="bg-white rounded-xl px-4 py-3.5 shadow-sm border border-cream-200/70 relative overflow-hidden group hover:shadow-md transition-all duration-300 flex items-center gap-3.5">
          <div className="absolute right-1 -bottom-2 opacity-[0.04] group-hover:scale-110 transition-transform duration-300 pointer-events-none">
            <TrendingUp className="w-20 h-20 text-maroon-800" />
          </div>
          <div className="p-2.5 rounded-lg bg-maroon-50 text-maroon-700 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-wider truncate">{t('dashboard.todayRevenue')}</h3>
              <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full shrink-0">{t('common.active')}</span>
            </div>
            <p className="text-xl font-bold text-slate-800 font-sans mt-0.5 leading-tight">
              ₹{stats.today_sales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {/* Today's Bills */}
        <div className="bg-white rounded-xl px-4 py-3.5 shadow-sm border border-cream-200/70 relative overflow-hidden group hover:shadow-md transition-all duration-300 flex items-center gap-3.5">
          <div className="absolute right-1 -bottom-2 opacity-[0.04] group-hover:scale-110 transition-transform duration-300 pointer-events-none">
            <Receipt className="w-20 h-20 text-gold-800" />
          </div>
          <div className="p-2.5 rounded-lg bg-gold-50 text-gold-700 shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-wider truncate">{t('dashboard.todayInvoices')}</h3>
              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full shrink-0">{t('dashboard.updated')}</span>
            </div>
            <p className="text-xl font-bold text-slate-800 font-sans mt-0.5 leading-tight">
              {stats.today_bills} {t('dashboard.bills')}
            </p>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white rounded-xl px-4 py-3.5 shadow-sm border border-cream-200/70 relative overflow-hidden group hover:shadow-md transition-all duration-300 flex items-center gap-3.5">
          <div className="absolute right-1 -bottom-2 opacity-[0.04] group-hover:scale-110 transition-transform duration-300 pointer-events-none">
            <BadgeIndianRupee className="w-20 h-20 text-slate-700" />
          </div>
          <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
            <BadgeIndianRupee className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-wider truncate">{t('dashboard.totalRevenue')}</h3>
              <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full shrink-0">{t('dashboard.allTime')}</span>
            </div>
            <p className="text-xl font-bold text-slate-800 font-sans mt-0.5 leading-tight">
              ₹{stats.all_time_revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Analytics + Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-4 shadow-sm border border-cream-200/70 flex flex-col">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="text-base font-bold font-serif text-maroon-950 leading-tight">{t('dashboard.revenueAnalytics')}</h3>
              <p className="text-slate-400 text-[11px]">{t('dashboard.revenueAnalyticsSub')}</p>
            </div>
          </div>
          <div className="h-56 relative flex-1 min-h-[210px]">
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>

        {/* Top-Selling Products */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-cream-200/70 flex flex-col">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="text-base font-bold font-serif text-maroon-950 leading-tight">{t('dashboard.topSelling')}</h3>
              <p className="text-slate-400 text-[11px]">{t('dashboard.topSellingSub')}</p>
            </div>
          </div>
          <div className="space-y-2 flex-1">
            {stats.top_selling_products.length > 0 ? (
              stats.top_selling_products.map((prod, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-cream-50/60 border border-cream-200/40 hover:border-gold-300/60 transition-colors duration-150">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-6 h-6 rounded-md bg-maroon-900 text-gold-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                      #{idx + 1}
                    </div>
                    <span className="text-xs font-semibold text-slate-700 truncate" title={prod.name}>{prod.name}</span>
                  </div>
                  <span className="text-[11px] font-bold text-maroon-700 bg-maroon-50 px-2 py-0.5 rounded shrink-0">
                    {prod.quantity_sold} {t('dashboard.sold')}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center text-slate-400 text-xs py-6">{t('dashboard.noProductsSold')}</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-cream-200/70">
        <div className="flex justify-between items-center mb-2.5">
          <div>
            <h3 className="text-base font-bold font-serif text-maroon-950 leading-tight">{t('dashboard.recentBillings')}</h3>
            <p className="text-slate-400 text-[11px]">{t('dashboard.recentBillingsSub')}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-cream-200/70 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="pb-2">{t('dashboard.billNumber')}</th>
                <th className="pb-2">{t('common.time')}</th>
                <th className="pb-2">{t('dashboard.cashier')}</th>
                <th className="pb-2">{t('dashboard.paymentMode')}</th>
                <th className="pb-2 text-right">{t('dashboard.totalInvoice')}</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_transactions.length > 0 ? (
                stats.recent_transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-cream-100/60 last:border-b-0 text-xs text-slate-600 hover:bg-cream-50/40 transition-colors duration-150">
                    <td className="py-2 font-semibold text-maroon-900">{tx.bill_number}</td>
                    <td className="py-2 flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                      <Clock className="w-3 h-3" />
                      {new Date(tx.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2">{tx.cashier}</td>
                    <td className="py-2">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold 
                        ${tx.payment_mode === 'Cash' ? 'bg-green-50 text-green-700' : ''}
                        ${tx.payment_mode === 'UPI' ? 'bg-blue-50 text-blue-700' : ''}
                        ${tx.payment_mode === 'Card' ? 'bg-orange-50 text-orange-700' : ''}
                      `}>
                        {tx.payment_mode}
                      </span>
                    </td>
                    <td className="py-2 text-right font-bold text-slate-700">₹{tx.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400 text-xs py-6">{t('dashboard.noBillingRecords')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
