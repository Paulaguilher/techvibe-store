import React, { useState, useEffect } from 'react';
import {
  Smartphone, Laptop, Headphones, Cpu, Search, ShoppingCart, Heart, User as UserIcon,
  LogOut, Sun, Moon, ChevronRight, Star, Trash2, Plus, Minus, Check,
  AlertCircle, Package, Clock, MapPin, Phone, Mail, ArrowLeft,
  X, ChevronDown, RefreshCw, ShoppingBag
} from 'lucide-react';
import {
  db, dbOperations, fetchExchangeRates,
  Product, Category, User, Order, Review, CartItem
} from './data/database';
import { translations, Language } from './data/translations';
import AdminPanel from './components/admin/AdminPanel';

/* Color palette: Orange (#f97316), Black (#09090b), White (#ffffff) */

export default function App() {
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('lang') as Language) || 'pt');
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('darkMode') === 'true');

  const [currency, setCurrency] = useState<'AOA' | 'USD' | 'EUR'>('AOA');
  const [exchangeRates, setExchangeRates] = useState<{ AOA: number; USD: number; EUR: number }>({
    AOA: 825.5, USD: 1.0, EUR: 0.92
  });
  const [isRatesLoading, setIsRatesLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const s = localStorage.getItem('currentUser');
    return s ? JSON.parse(s) : null;
  });

  const [view, setView] = useState<'home' | 'products' | 'cart' | 'favorites' | 'profile' | 'admin' | 'auth' | 'checkout'>('home');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [, setUsers] = useState<User[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number>(3500);
  const [sortBy, setSortBy] = useState<string>('default');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewName, setNewReviewName] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'recover'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authAddress, setAuthAddress] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Quick Admin PIN access
  const [showAdminPin, setShowAdminPin] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState<string | null>(null);

  const [profileEditMode, setProfileEditMode] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');

  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [checkoutPayment, setCheckoutPayment] = useState<Order['paymentMethod']>('credit_card');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = translations[lang];

  const refreshDbStates = () => {
    setProducts(db.getProducts());
    setCategories(db.getCategories());
    setReviews(db.getReviews());
    setOrders(db.getOrders());
    setUsers(db.getUsers());
    if (currentUser) {
      setCartItems(dbOperations.getCartItems(currentUser.id));
      setFavorites(dbOperations.getFavoritesForUser(currentUser.id));
    } else {
      setCartItems([]);
      setFavorites([]);
    }
  };

  const showToast = (msg: string) => { setToastMessage(msg); setTimeout(() => setToastMessage(null), 3500); };

  useEffect(() => {
    refreshDbStates();
    setIsRatesLoading(true);
    fetchExchangeRates().then(r => { setExchangeRates(r); setIsRatesLoading(false); }).catch(() => setIsRatesLoading(false));
  }, [currentUser]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  const getPriceSymbol = () => currency === 'AOA' ? 'Kz' : currency === 'USD' ? '$' : '€';
  const convertPrice = (p: number) => (p * (exchangeRates[currency] || 1)).toFixed(2);
  const formatPrice = (p: number) => `${getPriceSymbol()}${convertPrice(p)}`;

  const getCartTotal = () => {
    let sub = 0;
    cartItems.forEach(i => { const pr = products.find(p => p.id === i.productId); if (pr) sub += pr.price * i.quantity; });
    const ship = sub > 150 || sub === 0 ? 0 : 10;
    const rate = exchangeRates[currency] || 1;
    return { subtotal: +(sub * rate).toFixed(2), shipping: +(ship * rate).toFixed(2), total: +((sub + ship) * rate).toFixed(2) };
  };

  const handleToggleFavorite = (pid: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!currentUser) { setView('auth'); setAuthMode('login'); setAuthError(lang === 'pt' ? 'Inicie sessão para favoritos.' : 'Login for favorites.'); return; }
    const u = dbOperations.toggleFavorite(currentUser.id, pid);
    setFavorites(u);
    showToast(favorites.includes(pid) ? (lang === 'pt' ? 'Removido dos favoritos!' : 'Removed!') : (lang === 'pt' ? 'Adicionado!' : 'Added!'));
  };

  const handleAddToCart = (pid: string, qty = 1, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!currentUser) { setView('auth'); setAuthMode('login'); setAuthError(lang === 'pt' ? 'Inicie sessão.' : 'Login required.'); return; }
    setCartItems(dbOperations.addToCart(currentUser.id, pid, qty));
    showToast(t.addedToCartAlert);
  };

  const handleUpdateCartQty = (pid: string, q: number) => { if (currentUser) setCartItems(dbOperations.updateCartQuantity(currentUser.id, pid, q)); };
  const handleRemoveFromCart = (pid: string) => { if (currentUser) { setCartItems(dbOperations.removeFromCart(currentUser.id, pid)); showToast(t.removedFromCartAlert); } };

  const uniqueBrands = Array.from(new Set(products.map(p => p.brand)));
  const filteredProducts = products.filter(p => {
    const s = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand.toLowerCase().includes(searchQuery.toLowerCase()) || p.descriptionPt.toLowerCase().includes(searchQuery.toLowerCase()) || p.descriptionEn.toLowerCase().includes(searchQuery.toLowerCase());
    const c = selectedCategoryId ? p.categoryId === selectedCategoryId : true;
    const b = selectedBrand ? p.brand === selectedBrand : true;
    const m = p.price <= maxPrice / (exchangeRates[currency] || 1);
    return s && c && b && m;
  }).sort((a, b) => sortBy === 'priceAsc' ? a.price - b.price : sortBy === 'priceDesc' ? b.price - a.price : sortBy === 'rating' ? b.rating - a.rating : 0);

  const bestSellingProducts = products.filter(p => p.isBestSeller);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newReviewName.trim() || !newReviewComment.trim()) { setReviewError(t.modalReviewError); return; }
    dbOperations.addReview(selectedProduct.id, newReviewName, newReviewRating, newReviewComment);
    setProducts(db.getProducts()); setReviews(db.getReviews());
    const rp = db.getProducts().find(p => p.id === selectedProduct.id);
    if (rp) setSelectedProduct(rp);
    setReviewSuccess(true); setReviewError(null); setNewReviewComment(''); setNewReviewName('');
    setTimeout(() => setReviewSuccess(false), 3000);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setAuthError(null); setAuthSuccess(null);
    if (authMode === 'login') {
      const r = dbOperations.login(authEmail, authPassword);
      if (r.success && r.user) {
        setCurrentUser(r.user); localStorage.setItem('currentUser', JSON.stringify(r.user));
        setProfileName(r.user.name); setProfilePhone(r.user.phone); setProfileAddress(r.user.address);
        showToast(lang === 'pt' ? 'Login com sucesso!' : 'Login successful!');
        setView(r.user.role === 'admin' ? 'admin' : 'home');
      } else setAuthError(r.error || '');
    } else if (authMode === 'register') {
      if (!authName || !authEmail || !authPassword) { setAuthError(lang === 'pt' ? 'Preencha os campos.' : 'Fill in fields.'); return; }
      const r = dbOperations.register(authName, authEmail, authPassword, authPhone, authAddress);
      if (r.success) { setAuthSuccess(lang === 'pt' ? 'Conta criada!' : 'Account created!'); setAuthMode('login'); setAuthPassword(''); }
      else setAuthError(r.error || '');
    } else {
      if (!authEmail) { setAuthError(lang === 'pt' ? 'Preencha email.' : 'Enter email.'); return; }
      const r = dbOperations.recoverPassword(authEmail);
      if (r.success) setAuthSuccess(`${t.authRecoverSuccess} ${r.tempPass}`);
      else setAuthError(r.error || '');
    }
  };

  const handleLogout = () => { setCurrentUser(null); localStorage.removeItem('currentUser'); showToast(t.authLogoutSuccess); setView('home'); };

  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault(); if (!currentUser) return;
    const r = dbOperations.updateUserProfile(currentUser.id, { name: profileName, phone: profilePhone, address: profileAddress });
    if (r.success && r.user) { setCurrentUser(r.user); localStorage.setItem('currentUser', JSON.stringify(r.user)); showToast(t.profileSuccess); setProfileEditMode(false); }
  };

  const handleProceedToCheckout = () => {
    if (!currentUser) { setView('auth'); setAuthMode('login'); setAuthError(lang === 'pt' ? 'Inicie sessão.' : 'Login required.'); return; }
    setCheckoutName(currentUser.name); setCheckoutEmail(currentUser.email); setCheckoutPhone(currentUser.phone); setCheckoutAddress(currentUser.address); setCheckoutError(null); setView('checkout');
  };

  const handleConfirmCheckout = (e: React.FormEvent) => {
    e.preventDefault(); if (!currentUser) return;
    if (!checkoutName || !checkoutEmail || !checkoutAddress || !checkoutPhone) { setCheckoutError(lang === 'pt' ? 'Preencha todos os campos.' : 'Fill all fields.'); return; }
    const r = dbOperations.createOrderFromCart(currentUser.id, { name: checkoutName, email: checkoutEmail, phone: checkoutPhone, address: checkoutAddress, paymentMethod: checkoutPayment }, currency, exchangeRates[currency] || 1);
    if (r.success) { showToast(`${t.checkoutSuccess} ${r.orderId}`); refreshDbStates(); setView('profile'); }
    else setCheckoutError(r.error || '');
  };

  /* ==================== RENDER ==================== */
  return (
    <div className="app-root min-h-screen flex flex-col transition-all duration-300">

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-orange-600 text-white px-5 py-4 rounded-xl shadow-2xl animate-bounce">
          <Check className="w-5 h-5" /><span className="font-medium text-sm">{toastMessage}</span>
        </div>
      )}

      {/* ==================== HEADER ==================== */}
      {view !== 'admin' && (
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-4">
            <div onClick={() => { setView('home'); setSelectedCategoryId(null); }} className="flex items-center gap-2 cursor-pointer group shrink-0">
              <div className="bg-orange-600 text-white p-2.5 rounded-xl group-hover:bg-orange-700 transition"><Cpu className="w-6 h-6 animate-pulse" /></div>
              <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-amber-500 dark:from-orange-400 dark:to-amber-300">{t.appName}</span>
            </div>

            <div className="hidden md:flex flex-1 max-w-md relative">
              <input type="text" placeholder={t.searchPlaceholder} value={searchQuery} onChange={e => { setSearchQuery(e.target.value); if (view !== 'products' && view !== 'home') setView('products'); }} className="w-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 pl-10 pr-4 py-2.5 rounded-xl text-sm border border-transparent focus:border-orange-500 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none transition-all" />
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
              {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-white"><X className="w-4 h-4" /></button>}
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button onClick={() => { const n = lang === 'pt' ? 'en' : 'pt'; setLang(n); localStorage.setItem('lang', n); }} className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1.5 text-xs font-semibold">
                <GlobeIcon />
                <span>{lang === 'pt' ? 'PT' : 'EN'}</span>
              </button>

              <div className="relative group">
                <button className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1 text-xs font-semibold">
                  <span>{currency}</span><ChevronDown className="w-3 h-3" />
                </button>
                <div className="absolute right-0 mt-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all z-50 py-1 min-w-[70px]">
                  {(['AOA', 'USD', 'EUR'] as const).map(cur => (
                    <button key={cur} onClick={() => setCurrency(cur)} className={`w-full text-left px-3 py-1.5 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-700 transition block font-medium ${currency === cur ? 'text-orange-600 dark:text-orange-400 font-bold' : ''}`}>{cur}</button>
                  ))}
                </div>
              </div>

              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition" title={darkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}>
                {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-yellow-500" />}
              </button>

              <button onClick={() => setView('favorites')} className={`p-2 rounded-xl transition relative ${view === 'favorites' ? 'text-orange-500 bg-orange-50 dark:bg-orange-950/30' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                <Heart className="w-5 h-5" />
                {favorites.length > 0 && <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{favorites.length}</span>}
              </button>

              <button onClick={() => setView('cart')} className={`p-2 rounded-xl transition relative ${view === 'cart' ? 'text-orange-600 bg-orange-50 dark:bg-orange-950/30' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                <ShoppingCart className="w-5 h-5" />
                {cartItems.length > 0 && <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold animate-pulse">{cartItems.reduce((a, c) => a + c.quantity, 0)}</span>}
              </button>

              {currentUser ? (
                <div className="flex items-center gap-1 sm:gap-2">
                  <button onClick={() => setView(currentUser.role === 'admin' ? 'admin' : 'profile')} className={`flex items-center gap-2 p-1.5 pr-3 rounded-xl transition text-sm font-semibold ${view === 'profile' ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                    <div className="w-7 h-7 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs font-bold uppercase">{currentUser.name.charAt(0)}</div>
                    <span className="hidden lg:inline-block max-w-[100px] truncate">{currentUser.name.split(' ')[0]}</span>
                  </button>
                  <button onClick={handleLogout} title={t.navLogout} className="p-2 rounded-xl text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition"><LogOut className="w-5 h-5" /></button>
                </div>
              ) : (
                <button onClick={() => { setView('auth'); setAuthMode('login'); }} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-md shadow-orange-500/20 transition">
                  <UserIcon className="w-4 h-4" /><span>{t.navLogin}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="md:hidden px-4 pb-4">
          <div className="relative">
            <input type="text" placeholder={t.searchPlaceholder} value={searchQuery} onChange={e => { setSearchQuery(e.target.value); if (view !== 'products' && view !== 'home') setView('products'); }} className="w-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 pl-10 pr-4 py-2 rounded-lg text-sm border border-transparent focus:border-orange-500 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none transition-all" />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
            {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-zinc-400"><X className="w-4 h-4" /></button>}
          </div>
        </div>
      </header>
      )}

      {/* ==================== MAIN ==================== */}
      <main className="flex-1 pb-16">

        {/* HOME */}
        {view === 'home' && (
          <div>
            <div className="relative overflow-hidden bg-gradient-to-br from-black to-zinc-900 text-white py-16 sm:py-24">
              <div className="absolute inset-0 opacity-15"><div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-orange-500 filter blur-3xl"></div><div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-amber-500 filter blur-3xl"></div></div>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid md:grid-cols-2 gap-12 items-center">
                <div className="space-y-6">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/30 uppercase">Premium Tech Hub</span>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight">{t.heroTitle}</h1>
                  <p className="text-zinc-300 text-lg sm:text-xl max-w-xl font-normal leading-relaxed">{t.heroSubtitle}</p>
                  {isRatesLoading && <div className="flex items-center gap-2 text-zinc-400 text-xs"><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>Syncing exchange rates...</span></div>}
                  <button onClick={() => setView('products')} className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3.5 rounded-xl font-bold transition shadow-lg shadow-orange-500/20 flex items-center gap-2 cursor-pointer"><span>{t.heroButton}</span><ChevronRight className="w-5 h-5" /></button>
                </div>
                <div className="relative flex justify-center">
                  <div className="relative w-full max-w-md h-80 sm:h-96 rounded-2xl overflow-hidden shadow-2xl border border-zinc-700 bg-black flex items-center justify-center">
                    <img src="https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=600&auto=format&fit=crop&q=80" alt="Banner" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                    <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-black/50 backdrop-blur-md border border-zinc-700/50">
                      <div className="flex justify-between items-center"><div><p className="text-xs text-orange-400 font-bold uppercase tracking-wider">Destaque Pro</p><h3 className="font-bold text-white text-lg">Dell XPS Ultrabook</h3></div><span className="bg-orange-600 text-white text-sm font-bold px-3 py-1 rounded-lg">{formatPrice(1899.99)}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <h2 className="text-3xl font-extrabold tracking-tight mb-8">{t.categoriesTitle}</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {categories.map(cat => {
                  let Icon: any = Cpu;
                  if (cat.icon === 'Smartphone') Icon = Smartphone;
                  if (cat.icon === 'Laptop') Icon = Laptop;
                  if (cat.icon === 'Headphones') Icon = Headphones;
                  return (
                    <div key={cat.id} onClick={() => { setSelectedCategoryId(cat.id); setView('products'); window.scrollTo({ top: 350, behavior: 'smooth' }); }} className="group cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-xs hover:border-orange-500 dark:hover:border-orange-500 transition duration-300 flex flex-col items-center text-center">
                      <div className="bg-orange-50 dark:bg-zinc-800 text-orange-600 dark:text-orange-400 p-5 rounded-2xl group-hover:bg-orange-600 group-hover:text-white transition duration-300 mb-4"><Icon className="w-8 h-8" /></div>
                      <h3 className="font-bold text-lg group-hover:text-orange-600 dark:group-hover:text-orange-400 transition">{lang === 'pt' ? cat.namePt : cat.nameEn}</h3>
                      <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">{products.filter(p => p.categoryId === cat.id).length} {lang === 'pt' ? 'Produtos' : 'Products'}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex justify-between items-center mb-8">
                <div><h2 className="text-3xl font-extrabold tracking-tight">{t.featuredTitle}</h2><p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">{lang === 'pt' ? 'Os mais requisitados' : 'Most requested'}</p></div>
                <button onClick={() => { setSelectedCategoryId(null); setView('products'); }} className="text-orange-600 dark:text-orange-400 text-sm font-bold hover:underline flex items-center gap-1 cursor-pointer"><span>{lang === 'pt' ? 'Ver Todos' : 'View All'}</span><ChevronRight className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {bestSellingProducts.slice(0, 4).map(prod => {
                  const nR = reviews.filter(r => r.productId === prod.id).length;
                  const isF = favorites.includes(prod.id);
                  return (
                    <div key={prod.id} onClick={() => setSelectedProduct(prod)} className="group cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col h-full relative">
                      <button onClick={e => handleToggleFavorite(prod.id, e)} className={`absolute top-4 right-4 z-10 p-2.5 rounded-full backdrop-blur-md border transition-all ${isF ? 'bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-950/40 dark:border-orange-900' : 'bg-white/80 border-zinc-200 text-zinc-500 hover:text-orange-600 hover:bg-white dark:bg-zinc-800/80 dark:border-zinc-700'}`}><Heart className="w-4 h-4 fill-current" /></button>
                      <span className="absolute top-4 left-4 z-10 bg-orange-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider">{t.bestSellerBadge}</span>
                      <div className="aspect-square w-full bg-zinc-100 dark:bg-zinc-800 relative overflow-hidden flex items-center justify-center"><img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /></div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">{prod.brand}</div>
                          <h3 className="font-extrabold text-zinc-800 dark:text-zinc-100 text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1">{prod.name}</h3>
                          <div className="flex items-center gap-1.5 mt-2"><div className="flex text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(prod.rating) ? 'fill-current' : 'text-zinc-300 dark:text-zinc-700'}`} />)}</div><span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{prod.rating.toFixed(1)} {nR > 0 ? t.reviewCount.replace('{{count}}', nR.toString()) : ''}</span></div>
                        </div>
                        <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                          <div><span className="text-xs text-zinc-500 block font-semibold">{lang === 'pt' ? 'Preço' : 'Price'}</span><span className="font-black text-lg text-orange-600 dark:text-orange-400">{formatPrice(prod.price)}</span></div>
                          {prod.stock > 0 ? <button onClick={e => handleAddToCart(prod.id, 1, e)} className="bg-black hover:bg-orange-600 dark:bg-zinc-800 dark:hover:bg-orange-600 text-white p-3 rounded-xl transition duration-300 cursor-pointer"><ShoppingCart className="w-4 h-4" /></button> : <span className="text-xs font-black text-red-500 bg-red-50 dark:bg-red-950/20 px-2 py-1.5 rounded-lg uppercase">{t.outOfStockBadge}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white py-12 mt-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-8 text-center md:text-left">
                <div className="flex flex-col md:flex-row items-center gap-4"><div className="bg-white/15 p-4 rounded-full"><Package className="w-8 h-8 text-white" /></div><div><h4 className="font-extrabold text-lg">{lang === 'pt' ? 'Portes Grátis' : 'Free Shipping'}</h4><p className="text-orange-100 text-sm mt-1">{lang === 'pt' ? 'Compras &gt; 150€' : 'Orders over €150'}</p></div></div>
                <div className="flex flex-col md:flex-row items-center gap-4"><div className="bg-white/15 p-4 rounded-full"><RefreshCw className="w-8 h-8 text-white animate-spin" style={{ animationDuration: '6s' }} /></div><div><h4 className="font-extrabold text-lg">{lang === 'pt' ? 'Preços Multimoeda' : 'Multi-Currency'}</h4><p className="text-orange-100 text-sm mt-1">{lang === 'pt' ? 'Convertidos via API' : 'Dynamic via API'}</p></div></div>
                <div className="flex flex-col md:flex-row items-center gap-4"><div className="bg-white/15 p-4 rounded-full"><Clock className="w-8 h-8 text-white" /></div><div><h4 className="font-extrabold text-lg">{lang === 'pt' ? 'Suporte Premium' : 'Premium Support'}</h4><p className="text-orange-100 text-sm mt-1">{lang === 'pt' ? 'Aconselhamento' : 'Expert advice'}</p></div></div>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {view === 'products' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col lg:flex-row gap-8">
              <aside className="w-full lg:w-64 shrink-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl h-fit">
                <div className="flex justify-between items-center mb-6"><h3 className="font-extrabold text-lg flex items-center gap-2"><Search className="w-4 h-4 text-orange-500" /><span>{t.filterTitle}</span></h3>{(selectedCategoryId || selectedBrand || searchQuery || sortBy !== 'default') && <button onClick={() => { setSelectedCategoryId(null); setSelectedBrand(null); setSearchQuery(''); setSortBy('default'); setMaxPrice(3500); }} className="text-xs font-bold text-red-500 hover:underline">{t.clearFilters}</button>}</div>
                <div className="mb-6"><label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">{t.filterCategory}</label>
                  <div className="space-y-1">
                    <button onClick={() => setSelectedCategoryId(null)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between items-center transition ${!selectedCategoryId ? 'bg-orange-50 dark:bg-orange-950/20 text-orange-600' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'}`}><span>{t.allCategories}</span><span className="bg-zinc-100 dark:bg-zinc-800 text-[10px] px-1.5 py-0.5 rounded font-bold">{products.length}</span></button>
                    {categories.map(cat => { const c = products.filter(p => p.categoryId === cat.id).length; return <button key={cat.id} onClick={() => setSelectedCategoryId(cat.id)} className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between items-center transition ${selectedCategoryId === cat.id ? 'bg-orange-50 dark:bg-orange-950/20 text-orange-600' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'}`}><span>{lang === 'pt' ? cat.namePt : cat.nameEn}</span><span className="bg-zinc-100 dark:bg-zinc-800 text-[10px] px-1.5 py-0.5 rounded font-bold">{c}</span></button>; })}
                  </div>
                </div>
                <div className="mb-6"><label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">{t.filterBrand}</label><select value={selectedBrand || ''} onChange={e => setSelectedBrand(e.target.value || null)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg focus:outline-none focus:border-orange-500 font-medium"><option value="">{t.allBrands}</option>{uniqueBrands.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
                <div className="mb-6"><div className="flex justify-between items-center mb-2"><label className="text-xs font-bold uppercase tracking-wider text-zinc-500">{t.filterPrice}</label><span className="text-xs font-black text-orange-600 dark:text-orange-400">{getPriceSymbol()}{maxPrice}</span></div><input type="range" min="50" max="3500" step="50" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))} className="w-full accent-orange-600 cursor-pointer" /></div>
                <div><label className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">{t.filterSort}</label><select value={sortBy} onChange={e => setSortBy(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg focus:outline-none focus:border-orange-500 font-medium"><option value="default">{t.sortDefault}</option><option value="priceAsc">{t.sortPriceAsc}</option><option value="priceDesc">{t.sortPriceDesc}</option><option value="rating">{t.sortRating}</option></select></div>
              </aside>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-extrabold tracking-tight">{selectedCategoryId ? (lang === 'pt' ? categories.find(c => c.id === selectedCategoryId)?.namePt : categories.find(c => c.id === selectedCategoryId)?.nameEn) : (lang === 'pt' ? 'Todos os Artigos' : 'All Articles')}</h2><p className="text-xs font-bold text-zinc-500">{filteredProducts.length} {lang === 'pt' ? 'produtos' : 'products'}</p></div>
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8"><AlertCircle className="w-12 h-12 text-zinc-400 mx-auto mb-4" /><p className="text-lg font-bold">{t.noProductsFound}</p><button onClick={() => { setSelectedCategoryId(null); setSelectedBrand(null); setSearchQuery(''); setMaxPrice(3500); }} className="mt-4 inline-block bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition cursor-pointer">{t.clearFilters}</button></div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProducts.map(prod => {
                      const nR = reviews.filter(r => r.productId === prod.id).length;
                      const isF = favorites.includes(prod.id);
                      return (
                        <div key={prod.id} onClick={() => setSelectedProduct(prod)} className="group cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col h-full relative">
                          <button onClick={e => handleToggleFavorite(prod.id, e)} className={`absolute top-3 right-3 z-10 p-2.5 rounded-full backdrop-blur-md border transition-all ${isF ? 'bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-950/40 dark:border-orange-900' : 'bg-white/80 border-zinc-200 text-zinc-500 hover:text-orange-600 hover:bg-white dark:bg-zinc-800/80 dark:border-zinc-700'}`}><Heart className="w-4 h-4 fill-current" /></button>
                          {prod.isBestSeller && <span className="absolute top-3 left-3 z-10 bg-orange-600 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-md tracking-wider">{t.bestSellerBadge}</span>}
                          <div className="aspect-square w-full bg-zinc-100 dark:bg-zinc-800 relative overflow-hidden flex items-center justify-center"><img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /></div>
                          <div className="p-5 flex-1 flex flex-col justify-between">
                            <div><div className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">{prod.brand}</div><h3 className="font-extrabold text-zinc-800 dark:text-zinc-100 text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1">{prod.name}</h3>
                              <div className="flex justify-between items-center mt-2.5"><div className="flex items-center gap-1.5"><div className="flex text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3 h-3 ${i < Math.round(prod.rating) ? 'fill-current' : 'text-zinc-300 dark:text-zinc-700'}`} />)}</div><span className="text-xs text-zinc-500 dark:text-zinc-400">{prod.rating.toFixed(1)} {nR > 0 ? t.reviewCount.replace('{{count}}', nR.toString()) : ''}</span></div><span className={`text-[10px] font-bold ${prod.stock > 0 ? 'text-zinc-500' : 'text-red-500 bg-red-50 dark:bg-red-950/25 px-1.5 py-0.5 rounded'}`}>{prod.stock > 0 ? `${prod.stock} un` : t.outOfStockBadge}</span></div>
                            </div>
                            <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800"><div><span className="text-[10px] text-zinc-500 block font-semibold">{lang === 'pt' ? 'Preço' : 'Price'}</span><span className="font-black text-lg text-orange-600 dark:text-orange-400">{formatPrice(prod.price)}</span></div>{prod.stock > 0 ? <button onClick={e => handleAddToCart(prod.id, 1, e)} className="bg-black hover:bg-orange-600 dark:bg-zinc-800 dark:hover:bg-orange-600 text-white p-3 rounded-xl transition duration-300 cursor-pointer"><ShoppingCart className="w-4 h-4" /></button> : <span className="text-[10px] font-black text-red-500 uppercase">{t.outOfStockBadge}</span>}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CART */}
        {view === 'cart' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-extrabold tracking-tight mb-8">{t.cartTitle}</h2>
            {cartItems.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8"><ShoppingCart className="w-16 h-16 text-zinc-400 mx-auto mb-4 animate-bounce" /><p className="text-lg font-bold text-zinc-600 dark:text-zinc-300">{t.cartEmpty}</p><button onClick={() => setView('products')} className="mt-6 bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold px-6 py-3 rounded-xl transition cursor-pointer">{t.cartGoShop}</button></div>
            ) : (
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">{cartItems.map(item => { const pr = products.find(p => p.id === item.productId); if (!pr) return null; return (<div key={item.productId} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl flex items-center gap-4 shadow-2xs"><img src={pr.image} alt={pr.name} className="w-16 h-16 object-cover rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100" /><div className="flex-1 min-w-0"><h4 className="font-extrabold text-sm truncate">{pr.name}</h4><p className="text-xs text-zinc-500 mt-0.5">{pr.brand}</p><div className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-1">{formatPrice(pr.price)}</div></div><div className="flex items-center gap-2 border border-zinc-200 dark:border-zinc-700 rounded-lg p-1 bg-zinc-50 dark:bg-zinc-800"><button onClick={() => handleUpdateCartQty(pr.id, item.quantity - 1)} className="p-1 text-zinc-500 hover:text-black dark:hover:text-white"><Minus className="w-3 h-3" /></button><span className="text-xs font-bold w-6 text-center">{item.quantity}</span><button onClick={() => handleUpdateCartQty(pr.id, item.quantity + 1)} disabled={item.quantity >= pr.stock} className="p-1 text-zinc-500 hover:text-black dark:hover:text-white disabled:opacity-30"><Plus className="w-3 h-3" /></button></div><button onClick={() => handleRemoveFromCart(pr.id)} className="p-2 text-zinc-400 hover:text-red-500 transition"><Trash2 className="w-4 h-4" /></button></div>); })}</div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl h-fit shadow-xs">
                  <h3 className="font-extrabold text-lg mb-4">{t.cartSummary}</h3>
                  <div className="space-y-3.5 text-sm pb-4 border-b border-zinc-200 dark:border-zinc-700"><div className="flex justify-between text-zinc-500 font-medium"><span>{t.cartSubtotal}</span><span>{getPriceSymbol()}{getCartTotal().subtotal.toFixed(2)}</span></div><div className="flex justify-between text-zinc-500 font-medium"><span>{t.cartShipping}</span><span>{getCartTotal().shipping === 0 ? t.cartShippingFree : `${getPriceSymbol()}${getCartTotal().shipping.toFixed(2)}`}</span></div></div>
                  <div className="flex justify-between font-black text-lg py-4"><span>{t.cartTotal}</span><span className="text-orange-600 dark:text-orange-400">{getPriceSymbol()}{getCartTotal().total.toFixed(2)}</span></div>
                  <button onClick={handleProceedToCheckout} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-xl transition shadow-md shadow-orange-500/20 cursor-pointer text-center block text-sm">{t.cartCheckoutBtn}</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CHECKOUT */}
        {view === 'checkout' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <button onClick={() => setView('cart')} className="flex items-center gap-1.5 text-zinc-500 hover:text-orange-600 text-xs font-bold mb-6"><ArrowLeft className="w-4 h-4" /><span>{lang === 'pt' ? 'Voltar ao Carrinho' : 'Back to Cart'}</span></button>
            <h2 className="text-3xl font-extrabold tracking-tight mb-8">{t.checkoutTitle}</h2>
            {checkoutError && <div className="bg-red-50 dark:bg-red-950/20 text-red-500 border border-red-200 dark:border-red-900 rounded-xl p-4 mb-6 flex items-center gap-3 text-sm font-semibold"><AlertCircle className="w-5 h-5 shrink-0" /><span>{checkoutError}</span></div>}
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <form onSubmit={handleConfirmCheckout} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-5">
                  <h3 className="font-extrabold text-lg border-b border-zinc-200 dark:border-zinc-700 pb-3">{t.checkoutDelivery}</h3>
                  <div><label className="text-xs font-bold text-zinc-500 block mb-1.5">{t.checkoutName} *</label><input type="text" required value={checkoutName} onChange={e => setCheckoutName(e.target.value)} className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-orange-500" /></div>
                  <div className="grid sm:grid-cols-2 gap-4"><div><label className="text-xs font-bold text-zinc-500 block mb-1.5">{t.checkoutEmail} *</label><input type="email" required value={checkoutEmail} onChange={e => setCheckoutEmail(e.target.value)} className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-orange-500" /></div><div><label className="text-xs font-bold text-zinc-500 block mb-1.5">{t.checkoutPhone} *</label><input type="text" required value={checkoutPhone} onChange={e => setCheckoutPhone(e.target.value)} className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-orange-500" /></div></div>
                  <div><label className="text-xs font-bold text-zinc-500 block mb-1.5">{t.checkoutAddress} *</label><textarea required rows={3} value={checkoutAddress} onChange={e => setCheckoutAddress(e.target.value)} className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-orange-500" /></div>
                  <div className="pt-3"><label className="text-xs font-bold text-zinc-500 block mb-3">{t.checkoutPayment}</label>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      {([['credit_card', t.checkoutCC], ['mbway', t.checkoutMBWay], ['paypal', 'PayPal'], ['bank_transfer', t.checkoutBT]] as const).map(pm => <label key={pm[0]} onClick={() => setCheckoutPayment(pm[0])} className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition ${checkoutPayment === pm[0] ? 'border-orange-600 bg-orange-50/40 dark:bg-orange-950/20' : 'border-zinc-200 dark:border-zinc-700'}`}><input type="radio" name="payment_method" checked={checkoutPayment === pm[0]} onChange={() => {}} className="text-orange-600 focus:ring-0" /><span className="text-xs font-bold">{pm[1]}</span></label>)}
                    </div>
                  </div>
                  <button type="submit" className="w-full mt-6 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-xl transition shadow-md shadow-orange-500/20 cursor-pointer">{t.checkoutConfirmBtn}</button>
                </form>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl"><h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-500 mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">{lang === 'pt' ? 'Artigos' : 'Items'}</h3><div className="space-y-3.5 max-h-72 overflow-y-auto pr-2">{cartItems.map(item => { const pr = products.find(p => p.id === item.productId); if (!pr) return null; return <div key={item.productId} className="flex justify-between items-center text-xs gap-3"><span className="font-bold truncate max-w-[130px]">{pr.name}</span><span className="text-zinc-500 font-medium shrink-0">x{item.quantity}</span><span className="font-bold text-zinc-800 dark:text-zinc-200 shrink-0">{formatPrice(pr.price * item.quantity)}</span></div>; })}</div>
                <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-700 space-y-2.5 text-sm"><div className="flex justify-between text-zinc-500"><span>{t.cartSubtotal}</span><span>{getPriceSymbol()}{getCartTotal().subtotal.toFixed(2)}</span></div><div className="flex justify-between text-zinc-500"><span>{t.cartShipping}</span><span>{getCartTotal().shipping === 0 ? t.cartShippingFree : `${getPriceSymbol()}${getCartTotal().shipping.toFixed(2)}`}</span></div><div className="flex justify-between font-black text-lg text-orange-600 dark:text-orange-400 pt-3 border-t border-zinc-100 dark:border-zinc-800"><span>{t.cartTotal}</span><span>{getPriceSymbol()}{getCartTotal().total.toFixed(2)}</span></div></div>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {view === 'profile' && currentUser && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-extrabold tracking-tight mb-8">{t.profileTitle}</h2>
            <div className="grid lg:grid-cols-3 gap-8">
              <div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl space-y-6">
                  <div className="text-center pb-4 border-b border-zinc-100 dark:border-zinc-800"><div className="w-16 h-16 rounded-full bg-orange-600 text-white flex items-center justify-center text-xl font-black mx-auto mb-3">{currentUser.name.charAt(0)}</div><h3 className="font-black text-lg">{currentUser.name}</h3><span className="text-xs bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-full font-bold">{currentUser.role === 'admin' ? t.authRoleAdmin : t.authRoleClient}</span></div>
                  {!profileEditMode ? (
                    <div className="space-y-4 text-xs"><div><span className="font-bold text-zinc-400 uppercase tracking-wider block mb-0.5">{t.authEmail}</span><p className="font-semibold text-sm">{currentUser.email}</p></div><div><span className="font-bold text-zinc-400 uppercase tracking-wider block mb-0.5">{t.authPhone}</span><p className="font-semibold text-sm">{currentUser.phone || '-'}</p></div><div><span className="font-bold text-zinc-400 uppercase tracking-wider block mb-0.5">{t.authAddress}</span><p className="font-semibold text-sm leading-relaxed">{currentUser.address || '-'}</p></div><div><span className="font-bold text-zinc-400 uppercase tracking-wider block mb-0.5">{t.profileJoined}</span><p className="font-semibold text-sm">{currentUser.joinedDate}</p></div><button onClick={() => { setProfileName(currentUser.name); setProfilePhone(currentUser.phone); setProfileAddress(currentUser.address); setProfileEditMode(true); }} className="w-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-white font-bold py-2.5 rounded-xl transition cursor-pointer">{lang === 'pt' ? 'Editar Dados' : 'Edit Information'}</button></div>
                  ) : (
                    <form onSubmit={handleProfileUpdate} className="space-y-4"><div><label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">{t.authName}</label><input type="text" required value={profileName} onChange={e => setProfileName(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div><label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">{t.authPhone}</label><input type="text" value={profilePhone} onChange={e => setProfilePhone(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div><label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">{t.authAddress}</label><textarea rows={2} value={profileAddress} onChange={e => setProfileAddress(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div className="flex gap-2.5 pt-2"><button type="submit" className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 rounded-lg text-xs">{t.profileSaveBtn}</button><button type="button" onClick={() => setProfileEditMode(false)} className="flex-1 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold py-2 rounded-lg">{t.adminBtnCancel}</button></div></form>
                  )}
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl h-full"><h3 className="font-extrabold text-xl mb-6 flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-orange-500" /><span>{t.profileOrders}</span></h3>
                  {orders.filter(o => o.userId === currentUser.id).length === 0 ? <div className="text-center py-12 text-zinc-500 font-medium"><p>{t.profileNoOrders}</p></div> : (
                    <div className="space-y-6">{orders.filter(o => o.userId === currentUser.id).map(ord => {
                      const ordItems = db.getOrderItems().filter(oi => oi.orderId === ord.id);
                      let sc = 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400', sl = t.statusPending;
                      if (ord.status === 'Paid') { sc = 'bg-orange-100 text-orange-800 dark:bg-orange-950/20 dark:text-orange-400'; sl = t.statusPaid; } else if (ord.status === 'Sent') { sc = 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200'; sl = t.statusSent; } else if (ord.status === 'Delivered') { sc = 'bg-green-100 text-green-800 dark:bg-green-950/20 dark:text-green-400'; sl = t.statusDelivered; }
                      const sym: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
                      return <div key={ord.id} className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-5"><div className="flex flex-wrap justify-between items-center gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4"><div><span className="text-xs font-bold text-zinc-500 uppercase">Order ID</span><p className="font-extrabold text-sm">{ord.id}</p></div><div><span className="text-xs font-bold text-zinc-500 uppercase">{lang === 'pt' ? 'Data' : 'Date'}</span><p className="font-bold text-sm">{ord.date}</p></div><div><span className="text-xs font-bold text-zinc-500 uppercase">{lang === 'pt' ? 'Estado' : 'Status'}</span><span className={`block mt-1 text-[10px] font-black uppercase px-2.5 py-1 rounded-md ${sc}`}>{sl}</span></div><div><span className="text-xs font-bold text-zinc-500 uppercase">Total</span><p className="font-black text-sm text-orange-600 dark:text-orange-400">{sym[ord.currency] || '€'}{ord.total.toFixed(2)}</p></div></div><div className="space-y-3">{ordItems.map(item => <div key={item.id} className="flex items-center gap-3 text-xs"><img src={item.productImage} alt={item.productName} className="w-10 h-10 object-cover rounded bg-zinc-100" /><div className="flex-1 min-w-0"><p className="font-bold truncate">{item.productName}</p><p className="text-zinc-500 font-semibold">{lang === 'pt' ? 'Quantidade' : 'Quantity'}: {item.quantity}</p></div><span className="font-bold text-zinc-700 dark:text-zinc-300">{sym[ord.currency] || '€'}{(item.price * item.quantity).toFixed(2)}</span></div>)}</div></div>;
                    })}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FAVORITES */}
        {view === 'favorites' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h2 className="text-3xl font-extrabold tracking-tight mb-8">{t.favTitle}</h2>
            {favorites.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8"><Heart className="w-16 h-16 text-orange-500/40 mx-auto mb-4 animate-pulse" /><p className="text-lg font-bold text-zinc-600 dark:text-zinc-300">{t.favEmpty}</p><button onClick={() => setView('products')} className="mt-6 bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold px-6 py-3 rounded-xl transition cursor-pointer">{t.cartGoShop}</button></div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">{products.filter(p => favorites.includes(p.id)).map(prod => <div key={prod.id} onClick={() => setSelectedProduct(prod)} className="group cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col h-full relative"><button onClick={e => handleToggleFavorite(prod.id, e)} className="absolute top-3 right-3 z-10 p-2.5 rounded-full backdrop-blur-md border transition-all bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-950/40 dark:border-orange-900"><Heart className="w-4 h-4 fill-current" /></button><div className="aspect-square w-full bg-zinc-100 dark:bg-zinc-800 relative overflow-hidden flex items-center justify-center"><img src={prod.image} alt={prod.name} className="w-full h-full object-cover" /></div><div className="p-5 flex-1 flex flex-col justify-between"><div><div className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">{prod.brand}</div><h3 className="font-extrabold text-zinc-800 dark:text-zinc-100 text-base group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1">{prod.name}</h3></div><div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800"><div><span className="text-[10px] text-zinc-500 block font-semibold">{lang === 'pt' ? 'Preço' : 'Price'}</span><span className="font-black text-lg text-orange-600 dark:text-orange-400">{formatPrice(prod.price)}</span></div>{prod.stock > 0 ? <button onClick={e => handleAddToCart(prod.id, 1, e)} className="bg-black hover:bg-orange-600 dark:bg-zinc-800 dark:hover:bg-orange-600 text-white p-3 rounded-xl transition duration-300 cursor-pointer"><ShoppingCart className="w-4 h-4" /></button> : <span className="text-[10px] font-black text-red-500 uppercase">{t.outOfStockBadge}</span>}</div></div></div>)}</div>
            )}
          </div>
        )}

        {/* AUTH - Login Normal (Clientes e Admin entram aqui) */}
        {view === 'auth' && (
          <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 rounded-3xl shadow-xl">
              <div className="text-center mb-6"><div className="w-14 h-14 bg-orange-100 dark:bg-orange-950/30 rounded-full flex items-center justify-center mx-auto mb-3"><Cpu className="w-7 h-7 text-orange-600 dark:text-orange-400" /></div><h2 className="text-2xl font-black tracking-tight">{authMode === 'login' && t.authLoginTitle}{authMode === 'register' && t.authRegisterTitle}{authMode === 'recover' && t.authRecoverTitle}</h2></div>
              {authError && <div className="bg-red-50 dark:bg-red-950/20 text-red-500 border border-red-200 dark:border-red-900 rounded-xl p-4 mb-4 text-xs font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /><span>{authError}</span></div>}
              {authSuccess && <div className="bg-green-50 dark:bg-green-950/20 text-green-600 border border-green-200 dark:border-green-900 rounded-xl p-4 mb-4 text-xs font-semibold flex items-center gap-2"><Check className="w-4 h-4 shrink-0" /><span>{authSuccess}</span></div>}
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">{t.authName} *</label><input type="text" required value={authName} onChange={e => setAuthName(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-zinc-900 dark:text-zinc-100" /></div>}
                <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">{t.authEmail} *</label><input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-zinc-900 dark:text-zinc-100" /></div>
                {authMode !== 'recover' && <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">{t.authPassword} *</label><input type="password" required value={authPassword} onChange={e => setAuthPassword(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3.5 py-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-zinc-900 dark:text-zinc-100" /></div>}
                {authMode === 'register' && <div className="grid grid-cols-2 gap-3"><div><label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">{t.authPhone}</label><input type="text" value={authPhone} onChange={e => setAuthPhone(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div><label className="text-[10px] font-bold text-zinc-500 uppercase block mb-1">{t.authAddress}</label><input type="text" value={authAddress} onChange={e => setAuthAddress(e.target.value)} className="w-full text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div></div>}
                <button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl transition cursor-pointer text-xs uppercase mt-3 tracking-wider shadow-md shadow-orange-500/20">{authMode === 'login' && t.authLoginBtn}{authMode === 'register' && t.authRegisterBtn}{authMode === 'recover' && t.authRecoverBtn}</button>
              </form>
              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-center space-y-2">
                {authMode === 'login' && <><button onClick={() => { setAuthMode('register'); setAuthError(null); }} className="text-xs text-orange-600 dark:text-orange-400 font-bold block mx-auto hover:underline">{t.authGoRegister}</button><button onClick={() => { setAuthMode('recover'); setAuthError(null); }} className="text-xs text-zinc-500 font-semibold block mx-auto hover:underline">{t.authGoRecover}</button></>}
                {authMode === 'register' && <button onClick={() => { setAuthMode('login'); setAuthError(null); }} className="text-xs text-orange-600 dark:text-orange-400 font-bold block mx-auto hover:underline">{t.authGoLogin}</button>}
                {authMode === 'recover' && <button onClick={() => { setAuthMode('login'); setAuthError(null); }} className="text-xs text-orange-600 dark:text-orange-400 font-bold block mx-auto hover:underline">{t.authGoLogin}</button>}
              </div>
              <div className="mt-6 bg-zinc-100 dark:bg-zinc-800/50 p-3.5 rounded-xl text-[10px] space-y-1.5 font-medium text-zinc-500">
                <p className="font-extrabold uppercase tracking-wide text-zinc-600 dark:text-zinc-400 mb-1">Demo Account</p>
                <div className="flex justify-between"><span>Client: <span className="font-bold">cliente@loja.com</span></span><span>Pass: <span className="font-bold">cliente123</span></span></div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ADMIN PANEL - Full screen, outside main */}
      {view === 'admin' && currentUser?.role === 'admin' && (
        <AdminPanel currentUser={currentUser} lang={lang} setLang={setLang} darkMode={darkMode} setDarkMode={setDarkMode} exchangeRates={exchangeRates} currency={currency} showToast={showToast} refreshDb={refreshDbStates} onBackToStore={() => { setView('home'); setSelectedCategoryId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      )}

      {/* ==================== FOOTER ==================== */}
      {view !== 'admin' && (
      <footer className="bg-black border-t border-zinc-800 pt-16 pb-8 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-10">
          <div><div className="flex items-center gap-2 mb-4"><div className="bg-orange-600 p-2 rounded-lg"><Cpu className="w-5 h-5 text-white" /></div><span className="font-extrabold text-lg text-orange-500">{t.appName}</span></div><p className="text-zinc-500 text-xs leading-relaxed max-w-sm">{t.footerDesc}</p></div>
          <div><h4 className="font-black text-sm uppercase tracking-wider mb-4 text-zinc-300">{t.footerQuickLinks}</h4><ul className="space-y-2.5 text-xs font-semibold text-zinc-500"><li><button onClick={() => { setView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-orange-500 transition">{t.navHome}</button></li><li><button onClick={() => { setView('products'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-orange-500 transition">{t.navProducts}</button></li><li><button onClick={() => setView('cart')} className="hover:text-orange-500 transition">{t.navCart}</button></li></ul></div>
          <div><h4 className="font-black text-sm uppercase tracking-wider mb-4 text-zinc-300">{t.footerContacts}</h4><div className="space-y-3.5 text-xs font-medium text-zinc-500"><p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-orange-500 shrink-0" /><span>Luanda, Angola</span></p><p className="flex items-center gap-2"><Phone className="w-4 h-4 text-orange-500 shrink-0" /><span>941 498 757</span></p><p className="flex items-center gap-2"><Mail className="w-4 h-4 text-orange-500 shrink-0" /><span>apoio@{t.appName.toLowerCase().replace(' ', '')}.com</span></p></div></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-center">
          <p className="text-[10px] text-zinc-600 font-bold">&copy; 2026 {t.appName}. {t.footerRights}</p>
          <button onClick={() => { setShowAdminPin(true); setAdminPinInput(''); setAdminPinError(null); }} className="text-[9px] text-zinc-800 dark:text-zinc-700 hover:text-zinc-500 dark:hover:text-zinc-400 transition cursor-pointer" title="Admin">⚙</button>
        </div>
      </footer>
      )}

      {/* ADMIN PIN MODAL */}
      {showAdminPin && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-sm shadow-2xl relative">
            <button onClick={() => { setShowAdminPin(false); setAdminPinInput(''); setAdminPinError(null); }} className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"><X className="w-5 h-5 text-zinc-500" /></button>
            <div className="p-8 text-center">
              <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              </div>
              <h3 className="text-lg font-black mb-1">{lang === 'pt' ? 'Acesso Admin' : 'Admin Access'}</h3>
              <p className="text-xs text-zinc-400 mb-5">{lang === 'pt' ? 'Introduza a senha de acesso' : 'Enter the access PIN'}</p>
              {adminPinError && <div className="bg-red-50 dark:bg-red-950/20 text-red-500 text-xs p-3 rounded-xl mb-4 font-semibold">{adminPinError}</div>}
              <input
                type="password"
                value={adminPinInput}
                onChange={e => { setAdminPinInput(e.target.value); setAdminPinError(null); }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    if (adminPinInput === '1234') {
                      const adminUser = db.getUsers().find(u => u.role === 'admin');
                      if (adminUser) {
                        const { password, ...safe } = adminUser;
                        setCurrentUser(safe as User);
                        localStorage.setItem('currentUser', JSON.stringify(safe));
                        showToast(lang === 'pt' ? 'Sessão de administrador iniciada!' : 'Admin session started!');
                        setView('admin');
                        setShowAdminPin(false);
                        setAdminPinInput('');
                      }
                    } else {
                      setAdminPinError(lang === 'pt' ? 'Senha incorreta' : 'Incorrect PIN');
                      setAdminPinInput('');
                    }
                  }
                }}
                placeholder="••••••"
                autoFocus
                className="w-full text-center text-2xl font-black tracking-[0.3em] bg-zinc-50 dark:bg-zinc-800 border-2 border-zinc-200 dark:border-zinc-700 px-4 py-3 rounded-xl focus:outline-none focus:border-orange-500 dark:focus:border-orange-500 text-zinc-900 dark:text-white mb-4"
              />
              <button
                onClick={() => {
                  if (adminPinInput === '1234') {
                    const adminUser = db.getUsers().find(u => u.role === 'admin');
                    if (adminUser) {
                      const { password, ...safe } = adminUser;
                      setCurrentUser(safe as User);
                      localStorage.setItem('currentUser', JSON.stringify(safe));
                      showToast(lang === 'pt' ? 'Sessão de administrador iniciada!' : 'Admin session started!');
                      setView('admin');
                      setShowAdminPin(false);
                      setAdminPinInput('');
                    }
                  } else {
                    setAdminPinError(lang === 'pt' ? 'Senha incorreta' : 'Incorrect PIN');
                    setAdminPinInput('');
                  }
                }}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl transition cursor-pointer text-sm"
              >
                {lang === 'pt' ? 'Entrar' : 'Enter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button onClick={() => setSelectedProduct(null)} className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition"><X className="w-5 h-5 text-zinc-600 dark:text-zinc-100" /></button>
            <div className="p-6 sm:p-8 grid md:grid-cols-2 gap-8">
              <div className="space-y-4"><div className="aspect-square rounded-2xl overflow-hidden bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center"><img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover" /></div><button onClick={() => handleToggleFavorite(selectedProduct.id)} className={`w-full flex items-center justify-center gap-2 font-bold text-xs py-3 rounded-xl border transition ${favorites.includes(selectedProduct.id) ? 'bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-950/20 dark:border-orange-900' : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:text-orange-600 dark:bg-zinc-800/50 dark:border-zinc-700'}`}><Heart className="w-4 h-4 fill-current" /><span>{favorites.includes(selectedProduct.id) ? (lang === 'pt' ? 'Nos Favoritos' : 'In Favorites') : (lang === 'pt' ? 'Adicionar aos Favoritos' : 'Add to Favorites')}</span></button></div>
              <div className="space-y-6">
                <div><span className="text-xs font-black text-orange-600 dark:text-orange-400 uppercase tracking-wider">{selectedProduct.brand}</span><h3 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white mt-1 leading-tight">{selectedProduct.name}</h3><div className="flex items-center gap-1.5 mt-2"><div className="flex text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-4 h-4 ${i < Math.round(selectedProduct.rating) ? 'fill-current' : 'text-zinc-300 dark:text-zinc-700'}`} />)}</div><span className="text-xs font-bold text-zinc-500">{selectedProduct.rating.toFixed(1)} {reviews.filter(r => r.productId === selectedProduct.id).length > 0 ? `(${reviews.filter(r => r.productId === selectedProduct.id).length} ${lang === 'pt' ? 'avaliações' : 'reviews'})` : ''}</span></div></div>
                <div><h4 className="text-xs font-extrabold text-zinc-400 uppercase tracking-wider mb-2">{t.modalDescription}</h4><p className="text-zinc-600 dark:text-zinc-300 text-sm leading-relaxed">{lang === 'pt' ? selectedProduct.descriptionPt : selectedProduct.descriptionEn}</p></div>
                <div className="flex items-center justify-between gap-4 py-4 border-y border-zinc-100 dark:border-zinc-800"><div><span className="text-xs font-semibold text-zinc-500 block mb-0.5">{lang === 'pt' ? 'Preço total' : 'Total price'}</span><span className="text-3xl font-black text-orange-600 dark:text-orange-400">{formatPrice(selectedProduct.price)}</span></div><div>{selectedProduct.stock > 0 ? <div className="space-y-1 text-right"><span className="inline-block bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400 text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider">{selectedProduct.stock} {lang === 'pt' ? 'unidades em stock' : 'units in stock'}</span>{selectedProduct.stock <= 5 && <p className="text-[10px] text-orange-500 font-bold">{t.limitedStockBadge.replace('{{qty}}', selectedProduct.stock.toString())}</p>}</div> : <span className="bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 text-xs font-black uppercase px-3 py-1.5 rounded-md">{t.outOfStockBadge}</span>}</div></div>
                {selectedProduct.stock > 0 && <button onClick={() => { handleAddToCart(selectedProduct.id, 1); setSelectedProduct(null); }} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl transition shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer text-sm"><ShoppingCart className="w-5 h-5" /><span>{t.addCartBtn}</span></button>}
              </div>
            </div>
            <div className="border-t border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 grid md:grid-cols-2 gap-8 bg-zinc-50/50 dark:bg-zinc-900/30">
              <div><h4 className="font-extrabold text-lg mb-4 flex items-center gap-2"><Star className="w-5 h-5 text-amber-500 fill-current" /><span>{t.modalReviews}</span></h4>{reviews.filter(r => r.productId === selectedProduct.id).length === 0 ? <p className="text-sm text-zinc-500 italic mt-2">{t.noReviews}</p> : <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">{reviews.filter(r => r.productId === selectedProduct.id).map(rev => <div key={rev.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl space-y-1.5"><div className="flex justify-between items-center"><span className="font-bold text-xs">{rev.userName}</span><span className="text-[10px] text-zinc-400 font-medium">{rev.date}</span></div><div className="flex text-amber-500">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-current' : 'text-zinc-300 dark:text-zinc-700'}`} />)}</div><p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">{rev.comment}</p></div>)}</div>}</div>
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl h-fit"><h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-500 mb-3">{t.modalWriteReview}</h4>{reviewSuccess && <div className="bg-green-50 dark:bg-green-950/20 text-green-600 border border-green-200 dark:border-green-900 rounded-xl p-3 mb-4 text-xs font-semibold flex items-center gap-2"><Check className="w-4 h-4 shrink-0" /><span>{t.modalReviewSuccess}</span></div>}{reviewError && <div className="bg-red-50 dark:bg-red-950/20 text-red-500 border border-red-200 dark:border-red-900 rounded-xl p-3 mb-4 text-xs font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /><span>{reviewError}</span></div>}<form onSubmit={handleAddReview} className="space-y-3.5 text-xs"><div><label className="font-bold text-zinc-500 block mb-1">{t.modalYourName}</label><input type="text" required value={newReviewName} onChange={e => setNewReviewName(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><div><label className="font-bold text-zinc-500 block mb-1">{t.modalRating}</label><select value={newReviewRating} onChange={e => setNewReviewRating(Number(e.target.value))} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg"><option value="5">★★★★★ (5)</option><option value="4">★★★★☆ (4)</option><option value="3">★★★☆☆ (3)</option><option value="2">★★☆☆☆ (2)</option><option value="1">★☆☆☆☆ (1)</option></select></div><div><label className="font-bold text-zinc-500 block mb-1">{t.modalComment}</label><textarea rows={3} required value={newReviewComment} onChange={e => setNewReviewComment(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg" /></div><button type="submit" className="w-full bg-black hover:bg-orange-600 dark:bg-zinc-800 dark:hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-center block text-xs">{t.modalSubmitReview}</button></form></div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

/* Globe icon component */
function GlobeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
  );
}
