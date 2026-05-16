import React, { useState, useEffect } from 'react';
import {
  Cpu, ShoppingBag, Users, Database, Star, FileSpreadsheet, Settings,
  DollarSign, Package, Clock, Plus, Minus, Trash2, Edit,
  X, Upload, Download, RefreshCw, BarChart3, Activity,
  ArrowRight, Shield, UserCheck, Tag,
  AlertTriangle, Search, Save, Undo,
  TrendingUp, PieChart, ArrowUpRight, Zap
} from 'lucide-react';
import {
  db, dbOperations,
  Product, Category, User, Order, Review, ActivityLog
} from '../../data/database';
import { Language } from '../../data/translations';

type AdminView = 'dashboard' | 'products' | 'orders' | 'users' | 'reviews' | 'database' | 'reports' | 'activity' | 'settings';

interface AdminPanelProps {
  currentUser: User;
  lang: Language;
  setLang: (l: Language) => void;
  darkMode: boolean;
  setDarkMode: (d: boolean) => void;
  exchangeRates: { AOA: number; USD: number; EUR: number };
  currency: 'AOA' | 'USD' | 'EUR';
  showToast: (msg: string) => void;
  refreshDb: () => void;
  onBackToStore: () => void;
}

/* ============================================================
   SIMPLE BAR CHART COMPONENT (Pure CSS)
   ============================================================ */
const BarChart: React.FC<{ data: { label: string; value: number; color: string }[]; maxValue: number }> = ({ data, maxValue }) => (
  <div className="flex items-end gap-2 h-32 mt-4">
    {data.map((d, i) => (
      <div key={i} className="flex-1 flex flex-col items-center gap-1">
        <span className="text-[9px] font-bold text-zinc-500">{d.value.toFixed(0)}</span>
        <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-t-md relative overflow-hidden" style={{ height: '100px' }}>
          <div className={`absolute bottom-0 w-full rounded-t-md transition-all duration-700 ${d.color}`} style={{ height: `${maxValue > 0 ? (d.value / maxValue) * 100 : 0}%` }} />
        </div>
        <span className="text-[8px] font-semibold text-zinc-400 truncate w-full text-center">{d.label}</span>
      </div>
    ))}
  </div>
);

/* ============================================================
   DONUT CHART COMPONENT (Pure SVG)
   ============================================================ */
const DonutChart: React.FC<{ data: { label: string; value: number; color: string }[] }> = ({ data }) => {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <p className="text-zinc-400 text-xs">Sem dados</p>;
  let cum = 0;
  const r = 40, cx = 50, cy = 50;
  const segments = data.map(d => {
    const start = (cum / total) * 2 * Math.PI - Math.PI / 2;
    cum += d.value;
    const end = (cum / total) * 2 * Math.PI - Math.PI / 2;
    const large = d.value / total > 0.5 ? 1 : 0;
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
    return { ...d, d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z` };
  });
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="w-28 h-28">
        {segments.map((s, i) => <path key={i} d={s.d} className={s.color.replace('bg-', 'fill-').replace('from-', 'fill-')} stroke="white" strokeWidth="1" />)}
        <circle cx={cx} cy={cy} r="22" className="fill-white dark:fill-black" />
      </svg>
      <div className="space-y-1">{data.map((d, i) => (
        <div key={i} className="flex items-center gap-2"><div className={`w-2.5 h-2.5 rounded-full ${d.color}`} /><span className="text-[10px] font-semibold text-zinc-500">{d.label} ({d.value})</span></div>
      ))}</div>
    </div>
  );
};

/* ============================================================
   MINI LINE CHART (Pure SVG sparkline)
   ============================================================ */
const Sparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const w = 120, h = 30;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-8" preserveAspectRatio="none">
      <polygon points={area} className={color.replace('text-', 'fill-')} opacity="0.15" />
      <polyline points={pts} fill="none" className={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

export default function AdminPanel({ currentUser, lang, setLang, darkMode, setDarkMode, exchangeRates, currency, showToast, refreshDb, onBackToStore }: AdminPanelProps) {
  const [activeView, setActiveView] = useState<AdminView>(() => (localStorage.getItem('adminView') as AdminView) || 'dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data states
  const [products, setProducts] = useState<Product[]>(db.getProducts());
  const [categories] = useState<Category[]>(db.getCategories());
  const [orders, setOrders] = useState<Order[]>(db.getOrders());
  const [users, setUsers] = useState<User[]>(db.getUsers());
  const [reviews, setReviews] = useState<Review[]>(db.getReviews());
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(db.getActivityLogs());

  // Product CRUD
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pPrice, setPPrice] = useState(0);
  const [pStock, setPStock] = useState(0);
  const [pDescPt, setPDescPt] = useState('');
  const [pDescEn, setPDescEn] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pImage, setPImage] = useState('');
  const [pBest, setPBest] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // User CRUD
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<'client' | 'admin'>('client');
  const [uPhone, setUPhone] = useState('');
  const [uAddress, setUAddress] = useState('');

  // Search
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [logSearch, setLogSearch] = useState('');

  // Date filter for dashboard
  const [dateRange] = useState<'30d'>('30d'); void dateRange;

  const log = (action: string, entity: string, entityId: string, details: string) => {
    dbOperations.logActivity(currentUser.id, currentUser.name, action, entity, entityId, details);
    setActivityLogs(db.getActivityLogs());
  };

  const sync = () => {
    setProducts(db.getProducts());
    setOrders(db.getOrders());
    setUsers(db.getUsers());
    setReviews(db.getReviews());
    setActivityLogs(db.getActivityLogs());
    refreshDb();
  };

  useEffect(() => {
    localStorage.setItem('adminView', activeView);
  }, [activeView]);

  const getSymbol = () => currency === 'AOA' ? 'Kz' : currency === 'USD' ? '$' : '€';
  const rate = exchangeRates[currency] || 1;
  const fPrice = (eur: number) => `${getSymbol()}${(eur * rate).toFixed(2)}`;

  // Stats calculations
  const totalSalesEur = orders.filter(o => o.status !== 'Pending').reduce((s, o) => s + (o.total / o.exchangeRate), 0);
  const clientCount = users.filter(u => u.role === 'client').length;
  const pendingCount = orders.filter(o => o.status === 'Pending').length;
  const monthOrders = orders.filter(o => { const d = new Date(o.date); const n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); });
  const prevMonthOrders = orders.filter(o => { const d = new Date(o.date); const n = new Date(); const pm = n.getMonth() === 0 ? 11 : n.getMonth() - 1; const py = n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear(); return d.getMonth() === pm && d.getFullYear() === py; });
  const ordersGrowth = prevMonthOrders.length > 0 ? (((monthOrders.length - prevMonthOrders.length) / prevMonthOrders.length) * 100).toFixed(0) : '0';

  // Monthly revenue for chart
  const monthlyRevenue: number[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const m = d.getMonth(), y = d.getFullYear();
    const rev = orders.filter(o => { const od = new Date(o.date); return od.getMonth() === m && od.getFullYear() === y && o.status !== 'Pending'; }).reduce((s, o) => s + (o.total / o.exchangeRate), 0);
    monthlyRevenue.push(rev);
  }
  const monthLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const currentMonth = new Date().getMonth();
  const chartLabels = monthlyRevenue.map((_, i) => monthLabels[(currentMonth - 5 + i + 12) % 12]);

  // Status distribution
  const statusDist = [
    { label: lang === 'pt' ? 'Pendente' : 'Pending', value: orders.filter(o => o.status === 'Pending').length, color: 'bg-amber-500' },
    { label: lang === 'pt' ? 'Pago' : 'Paid', value: orders.filter(o => o.status === 'Paid').length, color: 'bg-orange-500' },
    { label: lang === 'pt' ? 'Enviado' : 'Sent', value: orders.filter(o => o.status === 'Sent').length, color: 'bg-zinc-600' },
    { label: lang === 'pt' ? 'Entregue' : 'Delivered', value: orders.filter(o => o.status === 'Delivered').length, color: 'bg-green-500' },
  ];

  // Category revenue
  const catRevenue = categories.map(cat => {
    const catIds = products.filter(p => p.categoryId === cat.id).map(p => p.id);
    const items = db.getOrderItems().filter(i => catIds.includes(i.productId));
    const rev = items.reduce((s, i) => { const o = orders.find(ord => ord.id === i.orderId); return s + (i.price * i.quantity / (o?.exchangeRate || 1)); }, 0);
    return { label: lang === 'pt' ? cat.namePt : cat.nameEn, value: rev * rate, color: 'bg-orange-500' };
  });
  const maxCatRev = Math.max(...catRevenue.map(c => c.value), 1);

  // Navigation
  const navItems = [
    { id: 'dashboard' as AdminView, pt: 'Painel', en: 'Dashboard', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'products' as AdminView, pt: 'Produtos', en: 'Products', icon: <Cpu className="w-5 h-5" /> },
    { id: 'orders' as AdminView, pt: 'Encomendas', en: 'Orders', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'users' as AdminView, pt: 'Utilizadores', en: 'Users', icon: <Users className="w-5 h-5" /> },
    { id: 'reviews' as AdminView, pt: 'Avaliações', en: 'Reviews', icon: <Star className="w-5 h-5" /> },
    { id: 'activity' as AdminView, pt: 'Atividade', en: 'Activity', icon: <Activity className="w-5 h-5" /> },
    { id: 'database' as AdminView, pt: 'Base de Dados', en: 'Database', icon: <Database className="w-5 h-5" /> },
    { id: 'reports' as AdminView, pt: 'Relatórios', en: 'Reports', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { id: 'settings' as AdminView, pt: 'Definições', en: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  // Export CSV
  const exportCSV = (tableName: string, data: any[]) => {
    if (data.length === 0) { showToast(lang === 'pt' ? 'Sem dados' : 'No data'); return; }
    const headers = Object.keys(data[0]);
    const rows = [headers.join(',')];
    data.forEach(r => rows.push(headers.map(h => typeof r[h] === 'string' ? `"${(r[h] || '').replace(/"/g, '""')}"` : (r[h] ?? '')).join(',')));
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `techvibe_${tableName}_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    log('EXPORT', tableName, '', `Exported ${data.length} records`);
    showToast(`${tableName}.csv ${lang === 'pt' ? 'exportado!' : 'exported!'}`);
  };

  // Status badge
  const statusBadge = (status: string) => {
    const m: Record<string, string> = { 'Pending': 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400', 'Paid': 'bg-orange-100 text-orange-800 dark:bg-orange-950/30 dark:text-orange-400', 'Sent': 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200', 'Delivered': 'bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400' };
    const l: Record<string, string> = { 'Pending': lang === 'pt' ? 'Pendente' : 'Pending', 'Paid': lang === 'pt' ? 'Pago' : 'Paid', 'Sent': lang === 'pt' ? 'Enviado' : 'Sent', 'Delivered': lang === 'pt' ? 'Entregue' : 'Delivered' };
    return <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${m[status] || ''}`}>{l[status] || status}</span>;
  };

  // Product CRUD
  const openNewProduct = () => { setEditingProduct(null); setPName(''); setPPrice(199.99); setPStock(10); setPDescPt(''); setPDescEn(''); setPBrand(''); setPCatId(categories[0]?.id || ''); setPImage(''); setPBest(false); setShowProductModal(true); };
  const openEditProduct = (p: Product) => { setEditingProduct(p); setPName(p.name); setPPrice(p.price); setPStock(p.stock); setPDescPt(p.descriptionPt); setPDescEn(p.descriptionEn); setPBrand(p.brand); setPCatId(p.categoryId); setPImage(p.image); setPBest(p.isBestSeller); setShowProductModal(true); };
  const saveProduct = (e: React.FormEvent) => { e.preventDefault(); if (!pName || !pBrand || pPrice <= 0 || !pCatId) return; const defImg = 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=600&auto=format&fit=crop&q=80'; const data = { name: pName, price: pPrice, stock: pStock, descriptionPt: pDescPt || pName, descriptionEn: pDescEn || pName, brand: pBrand, categoryId: pCatId, image: pImage || defImg, isBestSeller: pBest }; if (editingProduct) { dbOperations.updateProduct(editingProduct.id, data); log('UPDATE', 'product', editingProduct.id, `Updated ${pName}`); } else { dbOperations.createProduct(data); log('CREATE', 'product', '', `Created ${pName}`); } setShowProductModal(false); sync(); };
  const deleteProduct = (id: string) => { const p = products.find(x => x.id === id); if (p && confirm(`${lang === 'pt' ? 'Apagar' : 'Delete'} "${p.name}"?`)) { dbOperations.deleteProduct(id); log('DELETE', 'product', id, `Deleted ${p.name}`); sync(); } };
  const simulateUpload = () => { setUploadProgress(0); const imgs = ['https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&auto=format&fit=crop&q=80', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&auto=format&fit=crop&q=80']; let i = 0; const timer = setInterval(() => { if (i < [20, 50, 80, 100].length) { setUploadProgress([20, 50, 80, 100][i]); i++; } else { clearInterval(timer); setPImage(imgs[Math.floor(Math.random() * imgs.length)]); setUploadProgress(null); } }, 250); };

  // User CRUD
  const openNewUser = () => { setEditingUser(null); setUName(''); setUEmail(''); setUPassword(''); setURole('client'); setUPhone(''); setUAddress(''); setShowUserModal(true); };
  const openEditUser = (u: User) => { setEditingUser(u); setUName(u.name); setUEmail(u.email); setUPassword(''); setURole(u.role); setUPhone(u.phone); setUAddress(u.address); setShowUserModal(true); };
  const saveUser = (e: React.FormEvent) => { e.preventDefault(); if (!uName || !uEmail) return; const all = db.getUsers(); if (editingUser) { const idx = all.findIndex(u => u.id === editingUser.id); if (idx !== -1) { all[idx] = { ...all[idx], name: uName, email: uEmail, role: uRole, phone: uPhone, address: uAddress }; if (uPassword) all[idx].password = uPassword; } db.saveUsers(all); log('UPDATE', 'user', editingUser.id, `Updated ${uName}`); } else { if (all.some(u => u.email.toLowerCase() === uEmail.toLowerCase())) return; all.push({ id: `u-${Date.now()}`, name: uName, email: uEmail, password: uPassword || '123456', role: uRole, phone: uPhone, address: uAddress, joinedDate: new Date().toISOString().split('T')[0] }); db.saveUsers(all); log('CREATE', 'user', '', `Created ${uName}`); } setShowUserModal(false); sync(); };
  const deleteUser = (id: string) => { if (id === currentUser.id) return; const u = users.find(x => x.id === id); if (u && confirm(`${lang === 'pt' ? 'Apagar' : 'Delete'} "${u.name}"?`)) { db.saveUsers(db.getUsers().filter(x => x.id !== id)); log('DELETE', 'user', id, `Deleted ${u.name}`); sync(); } };
  const toggleUserRole = (id: string) => { const all = db.getUsers(); const idx = all.findIndex(u => u.id === id); if (idx !== -1 && id !== currentUser.id) { all[idx].role = all[idx].role === 'admin' ? 'client' : 'admin'; db.saveUsers(all); log('UPDATE', 'user', id, `Changed role to ${all[idx].role}`); sync(); } };

  // Orders
  const updateOrderStatus = (orderId: string, status: Order['status']) => { dbOperations.updateOrderStatus(orderId, status); log('UPDATE', 'order', orderId, `Status: ${status}`); sync(); };
  const deleteOrder = (orderId: string) => { if (confirm(lang === 'pt' ? 'Apagar encomenda?' : 'Delete order?')) { db.saveOrders(db.getOrders().filter(o => o.id !== orderId)); db.saveOrderItems(db.getOrderItems().filter(i => i.orderId !== orderId)); log('DELETE', 'order', orderId, 'Deleted order'); sync(); } };

  // Reviews
  const deleteReview = (reviewId: string) => { const r = reviews.find(x => x.id === reviewId); if (r && confirm(lang === 'pt' ? 'Apagar avaliação?' : 'Delete review?')) { db.saveReviews(db.getReviews().filter(x => x.id !== reviewId)); log('DELETE', 'review', reviewId, `Deleted review by ${r.userName}`); sync(); } };

  // Filtered lists
  const filteredOrders = orders.filter(o => o.id.toLowerCase().includes(orderSearch.toLowerCase()) || o.name.toLowerCase().includes(orderSearch.toLowerCase()) || o.email.toLowerCase().includes(orderSearch.toLowerCase()));
  const filteredUsers = users.filter(u => u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase()));
  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.brand.toLowerCase().includes(productSearch.toLowerCase()));
  const filteredLogs = activityLogs.filter(l => l.action.toLowerCase().includes(logSearch.toLowerCase()) || l.userName.toLowerCase().includes(logSearch.toLowerCase()) || l.entity.toLowerCase().includes(logSearch.toLowerCase()));

  // Revenue trend for sparkline
  const revenueTrend = [120, 180, 150, 220, 190, 280, 240, 310, 290, 350, totalSalesEur];

  return (
    <div className="min-h-screen lg:flex lg:flex-row">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* SIDEBAR */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 lg:z-0 h-screen w-60 bg-black border-r border-zinc-800 flex flex-col transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="p-5 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-orange-600 to-amber-500 p-2.5 rounded-xl shadow-lg shadow-orange-500/20"><Shield className="w-6 h-6 text-white" /></div>
            <div><p className="text-sm font-black text-white tracking-tight">{lang === 'pt' ? 'Painel Admin' : 'Admin Panel'}</p><p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider">TechVibe Store</p></div>
          </div>
        </div>

        {/* User */}
        <div className="p-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-600 to-amber-500 text-white flex items-center justify-center font-black text-sm">{currentUser.name.charAt(0)}</div>
            <div className="min-w-0"><p className="text-xs font-bold text-white truncate">{currentUser.name}</p><span className="text-[9px] font-bold text-orange-500 uppercase tracking-wider">Administrador</span></div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navItems.map(item => (
            <button key={item.id} onClick={() => { setActiveView(item.id); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${activeView === item.id ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-lg shadow-orange-500/20' : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'}`}>
              {item.icon}
              <span className="truncate">{lang === 'pt' ? item.pt : item.en}</span>
              {item.id === 'orders' && pendingCount > 0 && activeView !== 'orders' && <span className="ml-auto bg-amber-500 text-white text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center">{pendingCount}</span>}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-zinc-800">
          <div className="bg-zinc-900 rounded-xl p-3 text-center">
            <p className="text-[9px] text-zinc-500 font-semibold mb-1">{lang === 'pt' ? 'Voltar à Loja' : 'Back to Store'}</p>
            <button onClick={onBackToStore} className="text-xs text-orange-500 hover:text-orange-400 font-bold transition flex items-center justify-center gap-1 mx-auto"><ArrowRight className="w-3 h-3" /><span>{lang === 'pt' ? 'Ver Loja' : 'View Store'}</span></button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* Top Bar - Laranja/Preto com controles */}
        <div className="sticky top-0 z-30 bg-gradient-to-r from-orange-600 to-orange-700 dark:from-zinc-900 dark:to-zinc-800 px-4 sm:px-6 py-3 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg bg-white/20 hover:bg-white/30 transition text-white"><svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
            <div><h1 className="text-lg sm:text-xl font-black text-white drop-shadow-sm">{navItems.find(n => n.id === activeView) ? (lang === 'pt' ? navItems.find(n => n.id === activeView)!.pt : navItems.find(n => n.id === activeView)!.en) : ''}</h1></div>
          </div>
          <div className="flex items-center gap-2">
            {/* Language Toggle */}
            <button onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
              {lang === 'pt' ? 'PT' : 'EN'}
            </button>
            {/* Dark Mode Toggle */}
            <button onClick={() => setDarkMode(!darkMode)} className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition" title={darkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}>
              {darkMode ? <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> : <svg className="w-4 h-4 text-yellow-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>}
            </button>
            {/* Refresh */}
            <button onClick={sync} className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition"><RefreshCw className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="p-4 sm:p-6">

          {/* ==================== DASHBOARD ==================== */}
          {activeView === 'dashboard' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { title: lang === 'pt' ? 'Receita Total' : 'Total Revenue', value: fPrice(totalSalesEur), icon: DollarSign, color: 'orange', growth: `${ordersGrowth}%`, trend: revenueTrend, bg: 'from-orange-500/10' },
                  { title: lang === 'pt' ? 'Pedidos' : 'Orders', value: String(orders.length), icon: ShoppingBag, color: 'amber', growth: `${monthOrders.length} ${lang === 'pt' ? 'este mês' : 'this month'}`, trend: [2, 5, 3, 7, 4, orders.length], bg: 'from-amber-500/10' },
                  { title: lang === 'pt' ? 'Pendentes' : 'Pending', value: String(pendingCount), icon: Clock, color: 'red', growth: pendingCount > 0 ? (lang === 'pt' ? 'requer atenção' : 'needs attention') : (lang === 'pt' ? 'tudo em dia' : 'all clear'), trend: [pendingCount, pendingCount + 1, pendingCount], bg: 'from-red-500/10' },
                  { title: lang === 'pt' ? 'Clientes' : 'Clients', value: String(clientCount), icon: Users, color: 'zinc', growth: `${users.length} ${lang === 'pt' ? 'total' : 'total'}`, trend: [1, 1, clientCount], bg: 'from-zinc-500/10' },
                ].map((kpi, i) => {
                  const IconComp = kpi.icon;
                  const colorMap: Record<string, string> = { orange: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30', amber: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30', red: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30', zinc: 'text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800' };
                  return (
                    <div key={i} className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
                      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl ${kpi.bg} to-transparent rounded-bl-3xl`} />
                      <div className="flex items-start justify-between relative z-10"><div><p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{kpi.title}</p><p className="text-xl sm:text-2xl font-black mt-1 text-zinc-900 dark:text-white">{kpi.value}</p><div className="flex items-center gap-1 mt-1.5"><ArrowUpRight className="w-3 h-3 text-green-500" /><span className="text-[10px] font-bold text-green-500">{kpi.growth}</span></div></div><div className={`${colorMap[kpi.color]} p-2.5 rounded-xl`}><IconComp className="w-5 h-5" /></div></div>
                      <div className="mt-3"><Sparkline values={kpi.trend} color={`text-${kpi.color}-500`} /></div>
                    </div>
                  );
                })}
              </div>

              {/* Charts Row */}
              <div className="grid md:grid-cols-3 gap-6">
                {/* Revenue Chart */}
                <div className="md:col-span-2 bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <div className="flex items-center justify-between mb-2"><h3 className="font-bold text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4 text-orange-500" /><span>{lang === 'pt' ? 'Receita Mensal' : 'Monthly Revenue'}</span></h3></div>
                  <BarChart data={chartLabels.map((l, i) => ({ label: l, value: monthlyRevenue[i] * rate, color: 'bg-gradient-to-t from-orange-600 to-amber-400' }))} maxValue={Math.max(...monthlyRevenue) * rate || 1} />
                </div>

                {/* Order Status Distribution */}
                <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><PieChart className="w-4 h-4 text-orange-500" /><span>{lang === 'pt' ? 'Estado Pedidos' : 'Order Status'}</span></h3>
                  <DonutChart data={statusDist} />
                </div>
              </div>

              {/* Category Revenue + Recent Orders */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Category Revenue */}
                <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-orange-500" /><span>{lang === 'pt' ? 'Receita por Categoria' : 'Revenue by Category'}</span></h3>
                  <div className="space-y-3">{catRevenue.map((cr, i) => (<div key={i}><div className="flex justify-between items-center mb-1"><span className="text-xs font-bold">{cr.label}</span><span className="text-xs font-black text-orange-600 dark:text-orange-400">{fPrice(cr.value / rate)}</span></div><div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden"><div className="bg-gradient-to-r from-orange-500 to-amber-400 h-full rounded-full transition-all duration-700" style={{ width: `${(cr.value / maxCatRev) * 100}%` }} /></div></div>))}</div>
                </div>

                {/* Recent Orders */}
                <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-sm flex items-center gap-2"><ShoppingBag className="w-4 h-4 text-orange-500" /><span>{lang === 'pt' ? 'Encomendas Recentes' : 'Recent Orders'}</span></h3><button onClick={() => setActiveView('orders')} className="text-[10px] text-orange-600 dark:text-orange-400 font-bold hover:underline flex items-center gap-0.5">{lang === 'pt' ? 'Ver todas' : 'View all'} <ArrowRight className="w-3 h-3" /></button></div>
                  <div className="space-y-2.5">{orders.slice(0, 5).map(ord => { const sym: Record<string, string> = { AOA: 'Kz', USD: '$', EUR: '€' }; return (<div key={ord.id} className="flex items-center justify-between py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0 last:pb-0"><div className="flex items-center gap-3"><div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black ${ord.status === 'Pending' ? 'bg-amber-100 text-amber-700' : ord.status === 'Paid' ? 'bg-orange-100 text-orange-700' : ord.status === 'Sent' ? 'bg-zinc-200 text-zinc-700' : 'bg-green-100 text-green-700'}`}>{ord.id.split('-')[1]}</div><div><p className="text-xs font-bold">{ord.name}</p><p className="text-[10px] text-zinc-400 font-semibold">{ord.date}</p></div></div><div className="text-right"><p className="text-xs font-black">{sym[ord.currency] || '€'}{ord.total.toFixed(2)}</p>{statusBadge(ord.status)}</div></div>); })}</div>
                </div>
              </div>

              {/* Low Stock + Top Products */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /><span>{lang === 'pt' ? 'Stock Baixo' : 'Low Stock'}</span></h3>
                  {products.filter(p => p.stock <= 5).length === 0 ? <p className="text-xs text-zinc-400 text-center py-6 font-semibold">{lang === 'pt' ? 'Stocks adequados ✓' : 'Stock healthy ✓'}</p> : (<div className="space-y-2.5">{products.filter(p => p.stock <= 5).map(p => (<div key={p.id} className="flex items-center justify-between"><div className="flex items-center gap-3"><img src={p.image} alt={p.name} className="w-8 h-8 object-cover rounded bg-zinc-100" /><div><p className="text-xs font-bold truncate max-w-[160px]">{p.name}</p><p className="text-[10px] text-zinc-400">{p.brand}</p></div></div><span className={`text-xs font-black px-2 py-0.5 rounded ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{p.stock === 0 ? '✗' : `${p.stock} un`}</span></div>))}</div>)}
                </div>
                <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-orange-500" /><span>{lang === 'pt' ? 'Mais Vendidos' : 'Best Sellers'}</span></h3>
                  <div className="space-y-2.5">{products.filter(p => p.isBestSeller).map((p, i) => (<div key={p.id} className="flex items-center justify-between"><div className="flex items-center gap-3"><span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${i === 0 ? 'bg-orange-100 text-orange-700' : 'bg-zinc-100 text-zinc-500'}`}>{i + 1}</span><p className="text-xs font-bold truncate max-w-[160px]">{p.name}</p></div><p className="text-xs font-black text-orange-600 dark:text-orange-400">{fPrice(p.price)}</p></div>))}</div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PRODUCTS ==================== */}
          {activeView === 'products' && (
            <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h2 className="font-black text-lg flex items-center gap-2"><Cpu className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Produtos' : 'Products'}</span><span className="text-xs font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">{products.length}</span></h2>
                <div className="flex items-center gap-2 w-full sm:w-auto"><div className="relative flex-1 sm:flex-initial"><input type="text" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder={lang === 'pt' ? 'Pesquisar...' : 'Search...'} className="w-full sm:w-56 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-orange-500" /><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" /></div><button onClick={openNewProduct} className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"><Plus className="w-3.5 h-3.5" /><span className="hidden sm:inline">{lang === 'pt' ? 'Novo' : 'New'}</span></button></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs"><thead><tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider font-extrabold"><th className="p-4">{lang === 'pt' ? 'Produto' : 'Product'}</th><th className="p-4 hidden sm:table-cell">{lang === 'pt' ? 'Categoria' : 'Category'}</th><th className="p-4">{lang === 'pt' ? 'Preço' : 'Price'}</th><th className="p-4 text-center">{lang === 'pt' ? 'Stock' : 'Stock'}</th><th className="p-4 hidden md:table-cell">{lang === 'pt' ? 'Avaliação' : 'Rating'}</th><th className="p-4 text-center">{lang === 'pt' ? 'Ações' : 'Actions'}</th></tr></thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-semibold">{filteredProducts.map(p => (<tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition"><td className="p-4"><div className="flex items-center gap-3"><img src={p.image} alt={p.name} className="w-11 h-11 object-cover rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100" /><div><p className="font-bold truncate max-w-[180px]">{p.name}</p><p className="text-[10px] text-zinc-400">{p.brand}</p></div></div></td><td className="p-4 hidden sm:table-cell"><span className="bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold px-2 py-0.5 rounded-md">{lang === 'pt' ? categories.find(c => c.id === p.categoryId)?.namePt : categories.find(c => c.id === p.categoryId)?.nameEn}</span></td><td className="p-4 font-bold text-orange-600 dark:text-orange-400">€{p.price.toFixed(2)}</td><td className="p-4 text-center"><div className="flex items-center justify-center gap-1"><button onClick={() => { dbOperations.updateProduct(p.id, { stock: Math.max(0, p.stock - 1) }); sync(); }} className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded text-zinc-400"><Minus className="w-3 h-3" /></button><span className={`text-xs font-black w-7 text-center ${p.stock <= 5 ? 'text-amber-600' : 'text-zinc-700 dark:text-zinc-300'}`}>{p.stock}</span><button onClick={() => { dbOperations.updateProduct(p.id, { stock: p.stock + 1 }); sync(); }} className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded text-zinc-400"><Plus className="w-3 h-3" /></button></div></td><td className="p-4 hidden md:table-cell"><div className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-500 fill-current" /><span className="font-bold">{p.rating.toFixed(1)}</span></div></td><td className="p-4"><div className="flex justify-center gap-1"><button onClick={() => openEditProduct(p)} className="p-2 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg transition"><Edit className="w-4 h-4" /></button><button onClick={() => deleteProduct(p.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"><Trash2 className="w-4 h-4" /></button></div></td></tr>))}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== ORDERS ==================== */}
          {activeView === 'orders' && (
            <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h2 className="font-black text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Encomendas' : 'Orders'}</span><span className="text-xs font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">{orders.length}</span></h2>
                <div className="relative w-full sm:w-64"><input type="text" value={orderSearch} onChange={e => setOrderSearch(e.target.value)} placeholder={lang === 'pt' ? 'Pesquisar...' : 'Search...'} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-orange-500" /><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" /></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs"><thead><tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider font-extrabold"><th className="p-4">ID</th><th className="p-4">{lang === 'pt' ? 'Cliente' : 'Customer'}</th><th className="p-4 hidden sm:table-cell">{lang === 'pt' ? 'Método' : 'Method'}</th><th className="p-4 hidden md:table-cell">{lang === 'pt' ? 'Data' : 'Date'}</th><th className="p-4">Total</th><th className="p-4">{lang === 'pt' ? 'Estado' : 'Status'}</th><th className="p-4 text-center">{lang === 'pt' ? 'Ações' : 'Actions'}</th></tr></thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-semibold">{filteredOrders.map(ord => { const sym: Record<string, string> = { AOA: 'Kz', USD: '$', EUR: '€' }; const pml: Record<string, string> = { credit_card: '💳', mbway: '📱', paypal: '🅿️', bank_transfer: '🏦' }; return (<tr key={ord.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition"><td className="p-4 font-bold">{ord.id}</td><td className="p-4"><p className="font-bold">{ord.name}</p><p className="text-[10px] text-zinc-400">{ord.email}</p></td><td className="p-4 hidden sm:table-cell text-sm">{pml[ord.paymentMethod] || ord.paymentMethod}</td><td className="p-4 hidden md:table-cell text-zinc-500">{ord.date}</td><td className="p-4 font-bold text-orange-600 dark:text-orange-400">{sym[ord.currency] || '€'}{ord.total.toFixed(2)}</td><td className="p-4"><select value={ord.status} onChange={e => updateOrderStatus(ord.id, e.target.value as Order['status'])} className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2 py-1 rounded-lg text-[10px] font-bold focus:outline-none focus:border-orange-500"><option value="Pending">{lang === 'pt' ? 'Pendente' : 'Pending'}</option><option value="Paid">{lang === 'pt' ? 'Pago' : 'Paid'}</option><option value="Sent">{lang === 'pt' ? 'Enviado' : 'Sent'}</option><option value="Delivered">{lang === 'pt' ? 'Entregue' : 'Delivered'}</option></select></td><td className="p-4 text-center"><button onClick={() => deleteOrder(ord.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"><Trash2 className="w-3.5 h-3.5" /></button></td></tr>); })}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== USERS ==================== */}
          {activeView === 'users' && (
            <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h2 className="font-black text-lg flex items-center gap-2"><Users className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Utilizadores' : 'Users'}</span><span className="text-xs font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">{users.length}</span></h2>
                <div className="flex items-center gap-2 w-full sm:w-auto"><div className="relative flex-1 sm:flex-initial"><input type="text" value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder={lang === 'pt' ? 'Pesquisar...' : 'Search...'} className="w-full sm:w-56 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-orange-500" /><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" /></div><button onClick={openNewUser} className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"><Plus className="w-3.5 h-3.5" /><span className="hidden sm:inline">{lang === 'pt' ? 'Novo' : 'New'}</span></button></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs"><thead><tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider font-extrabold"><th className="p-4">{lang === 'pt' ? 'Utilizador' : 'User'}</th><th className="p-4 hidden sm:table-cell">{lang === 'pt' ? 'Contacto' : 'Contact'}</th><th className="p-4">Papel</th><th className="p-4 hidden md:table-cell">{lang === 'pt' ? 'Registo' : 'Joined'}</th><th className="p-4 text-center">{lang === 'pt' ? 'Ações' : 'Actions'}</th></tr></thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-semibold">{filteredUsers.map(u => (<tr key={u.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition"><td className="p-4"><div className="flex items-center gap-3"><div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black ${u.role === 'admin' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'}`}>{u.name.charAt(0)}</div><div><p className="font-bold">{u.name}</p><p className="text-[10px] text-zinc-400">{u.email}</p></div></div></td><td className="p-4 hidden sm:table-cell text-zinc-500">{u.phone || '-'}</td><td className="p-4"><span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg ${u.role === 'admin' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400' : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'}`}>{u.role === 'admin' ? 'Admin' : (lang === 'pt' ? 'Cliente' : 'Client')}</span></td><td className="p-4 hidden md:table-cell text-zinc-500">{u.joinedDate}</td><td className="p-4"><div className="flex justify-center gap-1"><button onClick={() => openEditUser(u)} className="p-1.5 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg transition"><Edit className="w-3.5 h-3.5" /></button><button onClick={() => toggleUserRole(u.id)} className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg transition"><UserCheck className="w-3.5 h-3.5" /></button><button onClick={() => deleteUser(u.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"><Trash2 className="w-3.5 h-3.5" /></button></div></td></tr>))}</tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== REVIEWS ==================== */}
          {activeView === 'reviews' && (
            <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 border-b border-zinc-100 dark:border-zinc-800"><h2 className="font-black text-lg flex items-center gap-2"><Star className="w-5 h-5 text-amber-500 fill-current" /><span>{lang === 'pt' ? 'Avaliações' : 'Reviews'}</span><span className="text-xs font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">{reviews.length}</span></h2></div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">{reviews.length === 0 ? <p className="text-center py-12 text-sm text-zinc-400 font-semibold">{lang === 'pt' ? 'Nenhuma avaliação.' : 'No reviews.'}</p> : reviews.map(rev => { const prod = products.find(p => p.id === rev.productId); return (<div key={rev.id} className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/10 transition"><div className="flex items-start gap-4 flex-1 min-w-0">{prod && <img src={prod.image} alt={prod.name} className="w-12 h-12 object-cover rounded-lg border border-zinc-200 dark:border-zinc-700 shrink-0" />}<div className="min-w-0"><div className="flex items-center gap-2 flex-wrap"><span className="text-xs font-bold">{rev.userName}</span><div className="flex text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-current' : 'text-zinc-300 dark:text-zinc-700'}`} />)}</div><span className="text-[10px] text-zinc-400">{rev.date}</span></div><p className="text-xs text-zinc-500 mt-0.5">{lang === 'pt' ? 'Sobre' : 'About'}: <span className="font-bold">{prod?.name || '—'}</span></p><p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{rev.comment}</p></div></div><button onClick={() => deleteReview(rev.id)} className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition shrink-0"><Trash2 className="w-4 h-4" /></button></div>); })}</div>
            </div>
          )}

          {/* ==================== ACTIVITY LOG ==================== */}
          {activeView === 'activity' && (
            <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h2 className="font-black text-lg flex items-center gap-2"><Activity className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Registo de Atividade' : 'Activity Log'}</span><span className="text-xs font-bold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">{activityLogs.length}</span></h2>
                <div className="relative w-full sm:w-64"><input type="text" value={logSearch} onChange={e => setLogSearch(e.target.value)} placeholder={lang === 'pt' ? 'Pesquisar...' : 'Search...'} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-orange-500" /><Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-400" /></div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs"><thead><tr className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider font-extrabold"><th className="p-4">{lang === 'pt' ? 'Data/Hora' : 'Timestamp'}</th><th className="p-4">{lang === 'pt' ? 'Utilizador' : 'User'}</th><th className="p-4">{lang === 'pt' ? 'Ação' : 'Action'}</th><th className="p-4 hidden sm:table-cell">Entidade</th><th className="p-4 hidden md:table-cell">Detalhes</th></tr></thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-semibold">{filteredLogs.slice(0, 50).map(l => { const actionColors: Record<string, string> = { CREATE: 'text-green-600 bg-green-50 dark:bg-green-950/20', UPDATE: 'text-blue-600 bg-blue-50 dark:bg-blue-950/20', DELETE: 'text-red-600 bg-red-50 dark:bg-red-950/20', EXPORT: 'text-purple-600 bg-purple-50 dark:bg-purple-950/20', LOGIN: 'text-zinc-600 bg-zinc-50 dark:bg-zinc-800' }; return (<tr key={l.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition"><td className="p-4 text-zinc-500 font-mono text-[10px]">{new Date(l.timestamp).toLocaleString()}</td><td className="p-4"><div className="flex items-center gap-2"><div className="w-6 h-6 rounded-full bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 flex items-center justify-center text-[9px] font-black">{l.userName.charAt(0)}</div><span className="font-bold">{l.userName}</span></div></td><td className="p-4"><span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${actionColors[l.action] || 'text-zinc-600 bg-zinc-50'}`}>{l.action}</span></td><td className="p-4 hidden sm:table-cell"><span className="text-zinc-500 font-semibold">{l.entity}</span></td><td className="p-4 hidden md:table-cell text-zinc-500 truncate max-w-[200px]">{l.details}</td></tr>); })}</tbody>
                </table>
              </div>
              {activityLogs.length === 0 && <p className="text-center py-12 text-sm text-zinc-400 font-semibold">{lang === 'pt' ? 'Nenhuma atividade registada.' : 'No activity logged.'}</p>}
            </div>
          )}

          {/* ==================== DATABASE ==================== */}
          {activeView === 'database' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl"><h2 className="font-black text-lg flex items-center gap-2 mb-1"><Database className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Base de Dados' : 'Database'}</span></h2><p className="text-zinc-500 dark:text-zinc-400 text-xs">{lang === 'pt' ? 'Esquema relacional com 9 tabelas e integridade referencial.' : 'Relational schema with 9 tables and referential integrity.'}</p></div>

              {/* ER Diagram */}
              <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                <h3 className="font-bold text-sm mb-4">{lang === 'pt' ? 'Diagrama ER' : 'ER Diagram'}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[{ name: 'users', color: 'from-orange-500 to-orange-600', fields: ['id (PK)', 'name', 'email', 'role', 'phone', 'address'] }, { name: 'products', color: 'from-amber-500 to-amber-600', fields: ['id (PK)', 'name', 'price', 'stock', 'categoryId (FK)', 'brand'] }, { name: 'orders', color: 'from-orange-500 to-red-600', fields: ['id (PK)', 'userId (FK)', 'total', 'status', 'date'] }, { name: 'order_items', color: 'from-amber-500 to-orange-600', fields: ['id (PK)', 'orderId (FK)', 'productId (FK)', 'price', 'qty'] }, { name: 'categories', color: 'from-zinc-600 to-zinc-700', fields: ['id (PK)', 'namePt', 'nameEn', 'slug'] }, { name: 'cart', color: 'from-zinc-500 to-zinc-600', fields: ['userId (FK)', 'productId (FK)', 'quantity'] }, { name: 'favorites', color: 'from-orange-400 to-orange-500', fields: ['userId (FK)', 'productId (FK)'] }, { name: 'reviews', color: 'from-amber-400 to-amber-500', fields: ['id (PK)', 'productId (FK)', 'rating', 'comment'] }].map(table => (
                    <div key={table.name} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl overflow-hidden"><div className={`bg-gradient-to-r ${table.color} text-white px-3 py-1.5 font-black text-[10px]`}>{table.name}</div><div className="p-2 space-y-0.5 font-mono text-[9px]">{table.fields.map((f, i) => (<div key={i} className={`flex items-center gap-1 ${f.includes('(PK)') ? 'text-amber-600 dark:text-amber-400 font-bold' : f.includes('(FK)') ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-500'}`}>{f.includes('(PK)') ? '🔑' : f.includes('(FK)') ? '🔗' : '○'} {f}</div>))}</div></div>
                  ))}
                </div>
              </div>

              {/* Table previews + export */}
              {[{ key: 'users', label: 'users', data: db.getUsers() }, { key: 'products', label: 'products', data: db.getProducts().map(p => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, brand: p.brand, categoryId: p.categoryId })) }, { key: 'categories', label: 'categories', data: db.getCategories() }, { key: 'orders', label: 'orders', data: db.getOrders().map(o => ({ id: o.id, userId: o.userId, total: o.total, status: o.status, date: o.date })) }, { key: 'order_items', label: 'order_items', data: db.getOrderItems().map(i => ({ id: i.id, orderId: i.orderId, productId: i.productId, price: i.price, quantity: i.quantity })) }, { key: 'activity_logs', label: 'activity_logs', data: db.getActivityLogs().map(l => ({ id: l.id, userId: l.userId, action: l.action, entity: l.entity, timestamp: l.timestamp })) }, { key: 'cart', label: 'cart', data: db.getCart() }, { key: 'favorites', label: 'favorites', data: db.getFavorites() }, { key: 'reviews', label: 'reviews', data: db.getReviews() }].map(table => (
                <div key={table.key} className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center"><h4 className="font-black text-sm text-orange-600 dark:text-orange-400 uppercase tracking-wider">{table.label} <span className="text-zinc-400 font-bold">({(table.data as any[]).length})</span></h4><div className="flex gap-2"><button onClick={() => exportCSV(table.label, table.data as any[])} className="bg-zinc-100 hover:bg-orange-50 dark:bg-zinc-800 dark:hover:bg-orange-950/20 text-zinc-700 dark:text-zinc-200 hover:text-orange-600 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition"><Download className="w-3 h-3" />CSV</button></div></div>
                  <div className="overflow-x-auto p-3"><div className="text-[10px] bg-black text-zinc-300 p-3 rounded-lg font-mono max-h-[160px] overflow-y-auto">{(table.data as any[]).length === 0 ? <p className="text-zinc-500 italic">{lang === 'pt' ? 'Vazio' : 'Empty'}</p> : (table.data as any[]).slice(0, 3).map((r: any, i: number) => <div key={i} className="py-0.5 border-b border-zinc-800 last:border-0">{JSON.stringify(r)}</div>)}</div></div>
                </div>
              ))}
            </div>
          )}

          {/* ==================== REPORTS ==================== */}
          {activeView === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl"><h2 className="font-black text-lg flex items-center gap-2 mb-1"><FileSpreadsheet className="w-5 h-5 text-orange-500" /><span>{lang === 'pt' ? 'Centro de Relatórios' : 'Reports Center'}</span></h2><p className="text-zinc-500 dark:text-zinc-400 text-xs">{lang === 'pt' ? 'Exportar dados em CSV para análise.' : 'Export data in CSV for analysis.'}</p></div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[{ key: 'users', name: lang === 'pt' ? 'Utilizadores' : 'Users', icon: <Users className="w-8 h-8" />, color: 'from-orange-500 to-orange-600', count: users.length, desc: lang === 'pt' ? 'Lista de todos os utilizadores registados' : 'List of all registered users' }, { key: 'products', name: lang === 'pt' ? 'Produtos' : 'Products', icon: <Cpu className="w-8 h-8" />, color: 'from-amber-500 to-amber-600', count: products.length, desc: lang === 'pt' ? 'Catálogo completo de produtos' : 'Complete product catalog' }, { key: 'orders', name: lang === 'pt' ? 'Encomendas' : 'Orders', icon: <ShoppingBag className="w-8 h-8" />, color: 'from-orange-500 to-red-600', count: orders.length, desc: lang === 'pt' ? 'Histórico completo de encomendas' : 'Complete order history' }, { key: 'order_items', name: lang === 'pt' ? 'Itens da Encomenda' : 'Order Items', icon: <Package className="w-8 h-8" />, color: 'from-zinc-600 to-zinc-700', count: db.getOrderItems().length, desc: lang === 'pt' ? 'Detalhes dos itens por encomenda' : 'Item details per order' }, { key: 'categories', name: lang === 'pt' ? 'Categorias' : 'Categories', icon: <Tag className="w-8 h-8" />, color: 'from-zinc-500 to-zinc-600', count: categories.length, desc: lang === 'pt' ? 'Categorias de produtos' : 'Product categories' }, { key: 'reviews', name: lang === 'pt' ? 'Avaliações' : 'Reviews', icon: <Star className="w-8 h-8" />, color: 'from-amber-400 to-amber-500', count: reviews.length, desc: lang === 'pt' ? 'Avaliações feitas pelos clientes' : 'Customer reviews' }, { key: 'activity_logs', name: lang === 'pt' ? 'Registo de Atividade' : 'Activity Log', icon: <Activity className="w-8 h-8" />, color: 'from-orange-400 to-orange-500', count: activityLogs.length, desc: lang === 'pt' ? 'Registo de todas as ações do sistema' : 'Log of all system actions' }, { key: 'cart', name: lang === 'pt' ? 'Carrinhos' : 'Carts', icon: <ShoppingCart className="w-8 h-8" />, color: 'from-orange-500 to-orange-600', count: db.getCart().length, desc: lang === 'pt' ? 'Carrinhos de compras ativos' : 'Active shopping carts' }, { key: 'favorites', name: lang === 'pt' ? 'Favoritos' : 'Favorites', icon: <Heart className="w-8 h-8" />, color: 'from-orange-500 to-orange-600', count: db.getFavorites().length, desc: lang === 'pt' ? 'Produtos favoritos dos utilizadores' : 'User favorite products' }].map(r => (
                  <div key={r.key} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all"><div className={`bg-gradient-to-r ${r.color} p-5 text-white flex items-center justify-between`}>{r.icon}<span className="text-2xl font-black">{r.count}</span></div><div className="p-5"><h4 className="font-black text-sm">{r.name}</h4><p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 mb-4">{r.desc}</p><button onClick={() => exportCSV(r.key, (db as any)[`get${r.key.charAt(0).toUpperCase() + r.key.slice(1)}`]?.() || [])} className="w-full bg-zinc-100 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/20 text-zinc-700 dark:text-zinc-200 hover:text-orange-600 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"><Download className="w-3.5 h-3.5" />{lang === 'pt' ? 'Exportar CSV' : 'Export CSV'}</button></div></div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== SETTINGS ==================== */}
          {activeView === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl"><h2 className="font-black text-lg flex items-center gap-2 mb-1"><Settings className="w-5 h-5 text-zinc-500" /><span>{lang === 'pt' ? 'Definições' : 'Settings'}</span></h2></div>
              <div className="bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-5">
                <h3 className="font-bold text-sm">{lang === 'pt' ? 'Informação do Sistema' : 'System Info'}</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {[{ l: lang === 'pt' ? 'Base de Dados' : 'Database', v: 'localStorage' }, { l: lang === 'pt' ? 'API Externa' : 'External API', v: 'Frankfurter (Taxas)' }, { l: lang === 'pt' ? 'Moedas' : 'Currencies', v: 'EUR · USD · GBP' }, { l: lang === 'pt' ? 'Idiomas' : 'Languages', v: 'Português · English' }, { l: lang === 'pt' ? 'Tabelas' : 'Tables', v: '9 tables' }, { l: lang === 'pt' ? 'Registos Atividade' : 'Activity Logs', v: `${activityLogs.length} entries` }].map((item, i) => <div key={i} className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg"><p className="text-[10px] text-zinc-400 font-bold uppercase">{item.l}</p><p className="font-black mt-0.5">{item.v}</p></div>)}
                </div>
                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <h3 className="font-bold text-sm text-red-500 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /><span>{lang === 'pt' ? 'Zona de Perigo' : 'Danger Zone'}</span></h3>
                  <button onClick={() => { if (confirm(lang === 'pt' ? 'Apagar TODOS os dados?' : 'Erase ALL data?')) { localStorage.clear(); window.location.reload(); } }} className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"><Undo className="w-4 h-4" /><span>{lang === 'pt' ? 'Restaurar Dados' : 'Reset Data'}</span></button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ==================== MODALS ==================== */}

      {/* Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center sticky top-0 bg-white dark:bg-zinc-900 z-10"><h3 className="font-extrabold text-lg">{editingProduct ? (lang === 'pt' ? 'Editar Produto' : 'Edit Product') : (lang === 'pt' ? 'Novo Produto' : 'New Product')}</h3><button onClick={() => setShowProductModal(false)} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"><X className="w-5 h-5" /></button></div>
            <form onSubmit={saveProduct} className="p-5 space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-4"><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Nome' : 'Name'} *</label><input type="text" required value={pName} onChange={e => setPName(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Marca' : 'Brand'} *</label><input type="text" required value={pBrand} onChange={e => setPBrand(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 rounded-lg" /></div></div>
              <div className="grid grid-cols-3 gap-4"><div><label className="font-bold text-zinc-500 block mb-1">Preço (EUR) *</label><input type="number" step="0.01" required value={pPrice} onChange={e => setPPrice(Number(e.target.value))} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Stock' : 'Stock'} *</label><input type="number" required value={pStock} onChange={e => setPStock(Number(e.target.value))} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Categoria' : 'Category'} *</label><select value={pCatId} onChange={e => setPCatId(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 rounded-lg">{categories.map(c => <option key={c.id} value={c.id}>{lang === 'pt' ? c.namePt : c.nameEn}</option>)}</select></div></div>
              <div className="grid sm:grid-cols-2 gap-4"><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Descrição (PT)' : 'Description (PT)'}</label><textarea rows={2} value={pDescPt} onChange={e => setPDescPt(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Descrição (EN)' : 'Description (EN)'}</label><textarea rows={2} value={pDescEn} onChange={e => setPDescEn(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div></div>
              <div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Imagem URL' : 'Image URL'}</label><div className="flex gap-2"><input type="text" value={pImage} onChange={e => setPImage(e.target.value)} placeholder="https://..." className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /><button type="button" onClick={simulateUpload} disabled={uploadProgress !== null} className="bg-zinc-100 dark:bg-zinc-800 px-3 rounded-lg flex items-center gap-1 font-bold disabled:opacity-50"><Upload className="w-3.5 h-3.5" />Upload</button></div>{uploadProgress !== null && <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full mt-2 overflow-hidden"><div className="bg-orange-600 h-full transition-all duration-300" style={{ width: `${uploadProgress.toString()}%` }}></div></div>}{pImage && <img src={pImage} alt="Preview" className="mt-2 w-24 h-24 object-cover rounded-lg border border-zinc-200 dark:border-zinc-700" />}</div>
              <label className="flex items-center gap-2.5 font-bold text-zinc-500 cursor-pointer"><input type="checkbox" checked={pBest} onChange={e => setPBest(e.target.checked)} className="rounded border-zinc-300 text-orange-600" />{lang === 'pt' ? 'Mais Vendido' : 'Best Seller'}</label>
              <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800"><button type="button" onClick={() => setShowProductModal(false)} className="bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-bold px-5 py-2.5 rounded-xl">{lang === 'pt' ? 'Cancelar' : 'Cancel'}</button><button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-1.5"><Save className="w-3.5 h-3.5" />{lang === 'pt' ? 'Gravar' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center sticky top-0 bg-white dark:bg-zinc-900 z-10"><h3 className="font-extrabold text-lg">{editingUser ? (lang === 'pt' ? 'Editar Utilizador' : 'Edit User') : (lang === 'pt' ? 'Novo Utilizador' : 'New User')}</h3><button onClick={() => setShowUserModal(false)} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"><X className="w-5 h-5" /></button></div>
            <form onSubmit={saveUser} className="p-5 space-y-4 text-xs">
              <div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Nome' : 'Name'} *</label><input type="text" required value={uName} onChange={e => setUName(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg" /></div>
              <div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Email' : 'Email'} *</label><input type="email" required value={uEmail} onChange={e => setUEmail(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Senha' : 'Password'}</label><input type="text" value={uPassword} onChange={e => setUPassword(e.target.value)} placeholder={editingUser ? (lang === 'pt' ? 'Vazio = manter' : 'Blank = keep') : '******'} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Papel' : 'Role'}</label><select value={uRole} onChange={e => setURole(e.target.value as 'client' | 'admin')} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg"><option value="client">{lang === 'pt' ? 'Cliente' : 'Client'}</option><option value="admin">{lang === 'pt' ? 'Administrador' : 'Admin'}</option></select></div></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Telefone' : 'Phone'}</label><input type="text" value={uPhone} onChange={e => setUPhone(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{lang === 'pt' ? 'Morada' : 'Address'}</label><input type="text" value={uAddress} onChange={e => setUAddress(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg" /></div></div>
              <div className="pt-4 flex justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800"><button type="button" onClick={() => setShowUserModal(false)} className="bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-bold px-5 py-2.5 rounded-xl">{lang === 'pt' ? 'Cancelar' : 'Cancel'}</button><button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-1.5"><Save className="w-3.5 h-3.5" />{lang === 'pt' ? 'Gravar' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* Helper icons */
function ShoppingCart(props: any) { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>; }
function Heart(props: any) { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>; }
