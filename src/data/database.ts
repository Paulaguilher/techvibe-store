// Relational Database Simulation in localStorage
// Tables: users, products, categories, cart, orders, order_items, favorites, reviews, activity_logs

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  timestamp: string;
  ip: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'admin' | 'client';
  phone: string;
  address: string;
  joinedDate: string;
}

export interface Category {
  id: string;
  namePt: string;
  nameEn: string;
  slug: string;
  icon: string;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  name: string;
  price: number; // Base price in EUR
  descriptionPt: string;
  descriptionEn: string;
  stock: number;
  categoryId: string;
  brand: string;
  image: string;
  isBestSeller: boolean;
  rating: number;
}

export interface CartItem {
  userId: string;
  productId: string;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  name: string; // Delivery name
  email: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: 'credit_card' | 'bank_transfer' | 'paypal' | 'mbway';
  status: 'Pending' | 'Paid' | 'Sent' | 'Delivered';
  total: number; // In selected currency at the moment of purchase
  currency: 'AOA' | 'USD' | 'EUR';
  exchangeRate: number;
  date: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  productImage: string;
  price: number; // Price of product at checkout (converted)
  quantity: number;
}

export interface Favorite {
  userId: string;
  productId: string;
}

// Initial Mock Data
const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-1', namePt: 'Smartphones', nameEn: 'Smartphones', slug: 'smartphones', icon: 'Smartphone' },
  { id: 'cat-2', namePt: 'Portáteis', nameEn: 'Laptops', slug: 'laptops', icon: 'Laptop' },
  { id: 'cat-3', namePt: 'Áudio & Som', nameEn: 'Audio & Sound', slug: 'audio', icon: 'Headphones' },
  { id: 'cat-4', namePt: 'Acessórios', nameEn: 'Accessories', slug: 'accessories', icon: 'Cpu' },
];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'iPhone 15 Pro Max',
    price: 1299.99,
    descriptionPt: 'O iPhone mais potente de sempre. Processador A17 Pro, ecrã Super Retina XDR de 6.7 polegadas e câmara de 48 MP com zoom ótico de 5x.',
    descriptionEn: 'The most powerful iPhone ever. A17 Pro chip, 6.7-inch Super Retina XDR screen, and 48 MP camera with 5x optical zoom.',
    stock: 14,
    categoryId: 'cat-1',
    brand: 'Apple',
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&auto=format&fit=crop&q=80',
    isBestSeller: true,
    rating: 4.8,
  },
  {
    id: 'prod-2',
    name: 'MacBook Pro 16" M3 Max',
    price: 2999.99,
    descriptionPt: 'Para profissionais de topo. Processador Apple M3 Max com CPU de 16 núcleos, GPU de 40 núcleos e 48 GB de memória unificada.',
    descriptionEn: 'For top professionals. Apple M3 Max chip with 16-core CPU, 40-core GPU, and 48 GB unified memory.',
    stock: 5,
    categoryId: 'cat-2',
    brand: 'Apple',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&auto=format&fit=crop&q=80',
    isBestSeller: true,
    rating: 4.9,
  },
  {
    id: 'prod-3',
    name: 'Sony WH-1000XM4 ANC',
    price: 249.99,
    descriptionPt: 'Auscultadores sem fios com cancelamento de ruído líder de mercado. Até 30 horas de bateria e som de alta resolução.',
    descriptionEn: 'Wireless headphones with industry-leading noise cancellation. Up to 30 hours of battery life and high-resolution sound.',
    stock: 25,
    categoryId: 'cat-3',
    brand: 'Sony',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    isBestSeller: true,
    rating: 4.7,
  },
  {
    id: 'prod-4',
    name: 'Apple Watch Ultra 2',
    price: 899.99,
    descriptionPt: 'O relógio de desporto mais robusto e capaz. Caixa de titânio de 49 mm, GPS de dupla frequência de alta precisão e até 36h de bateria.',
    descriptionEn: 'The ultimate sports and adventure watch. 49mm titanium case, high-precision dual-frequency GPS, and up to 36-hour battery.',
    stock: 8,
    categoryId: 'cat-4',
    brand: 'Apple',
    image: 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=600&auto=format&fit=crop&q=80',
    isBestSeller: false,
    rating: 4.6,
  },
  {
    id: 'prod-5',
    name: 'Bose SoundLink Revolve+',
    price: 199.99,
    descriptionPt: 'Coluna portátil Bluetooth com som de 360 graus de alta qualidade. Resistente à água (IP55) com pega de transporte flexível.',
    descriptionEn: 'Portable Bluetooth speaker with high-quality 360-degree sound. Water-resistant (IP55) with flexible fabric handle.',
    stock: 18,
    categoryId: 'cat-3',
    brand: 'Bose',
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80',
    isBestSeller: false,
    rating: 4.5,
  },
  {
    id: 'prod-6',
    name: 'Dell XPS 15 9530',
    price: 1899.99,
    descriptionPt: 'Ecrã InfinityEdge OLED de 15.6 polegadas, processador Intel Core i7 de 13ª geração, 32 GB RAM e placa gráfica NVIDIA RTX 4060.',
    descriptionEn: '15.6-inch OLED InfinityEdge display, 13th Gen Intel Core i7 processor, 32 GB RAM, and NVIDIA RTX 4060 graphics card.',
    stock: 7,
    categoryId: 'cat-2',
    brand: 'Dell',
    image: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=600&auto=format&fit=crop&q=80',
    isBestSeller: true,
    rating: 4.4,
  },
  {
    id: 'prod-7',
    name: 'iPad Air M2',
    price: 699.99,
    descriptionPt: 'Ecrã Liquid Retina de 11 polegadas, processador M2 de alta velocidade, câmara frontal ultra grande angular de 12 MP e Wi-Fi 6E.',
    descriptionEn: '11-inch Liquid Retina display, blazing-fast M2 chip, 12 MP Ultra Wide front camera, and Wi-Fi 6E.',
    stock: 12,
    categoryId: 'cat-1',
    brand: 'Apple',
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&auto=format&fit=crop&q=80',
    isBestSeller: false,
    rating: 4.7,
  },
  {
    id: 'prod-8',
    name: 'Logitech MX Master 3S',
    price: 109.99,
    descriptionPt: 'Rato ergonómico sem fios de alta precisão. Sensor ótico de 8000 DPI que funciona em vidro e botões de clique silencioso.',
    descriptionEn: 'High-precision wireless ergonomic mouse. 8000 DPI optical sensor that works on glass and quiet click buttons.',
    stock: 30,
    categoryId: 'cat-4',
    brand: 'Logitech',
    image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=600&auto=format&fit=crop&q=80',
    isBestSeller: true,
    rating: 4.8,
  }
];

const INITIAL_REVIEWS: Review[] = [
  { id: 'rev-1', productId: 'prod-1', userName: 'Carlos Santos', rating: 5, comment: 'Espetacular! A bateria dura imenso e as fotos à noite são incríveis.', date: '2026-02-15' },
  { id: 'rev-2', productId: 'prod-1', userName: 'Maria Silva', rating: 4, comment: 'Excelente qualidade, embora seja um pouco pesado.', date: '2026-02-18' },
  { id: 'rev-3', productId: 'prod-2', userName: 'João Costa', rating: 5, comment: 'A melhor máquina de desenvolvimento que já tive. Extremamente rápida!', date: '2026-02-10' },
  { id: 'rev-4', productId: 'prod-3', userName: 'Inês Mendes', rating: 5, comment: 'O cancelamento de ruído isola-me completamente do escritório. Recomendo.', date: '2026-02-22' },
];

const INITIAL_USERS: User[] = [
  {
    id: 'u-1',
    name: 'Administrador Principal',
    email: 'admin@techvibe.pt',
    password: '1234',
    role: 'admin',
    phone: '+351 912 345 678',
    address: 'Rua Major Kanhangulo, Luanda, Angola',
    joinedDate: '2025-01-10'
  },
  {
    id: 'u-2',
    name: 'Cliente Demonstrativo',
    email: 'cliente@loja.com',
    password: 'cliente123',
    role: 'client',
    phone: '+351 965 432 100',
    address: 'Rua de Santa Catarina 456, Porto, Portugal',
    joinedDate: '2025-02-01'
  }
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    userId: 'u-2',
    name: 'Cliente Demonstrativo',
    email: 'cliente@loja.com',
    phone: '+351 965 432 100',
    shippingAddress: 'Rua de Santa Catarina 456, Porto, Portugal',
    paymentMethod: 'mbway',
    status: 'Delivered',
    total: 249.99,
    currency: 'AOA',
    exchangeRate: 1,
    date: '2026-02-05'
  },
  {
    id: 'ord-1002',
    userId: 'u-2',
    name: 'Cliente Demonstrativo',
    email: 'cliente@loja.com',
    phone: '+351 965 432 100',
    shippingAddress: 'Rua de Santa Catarina 456, Porto, Portugal',
    paymentMethod: 'credit_card',
    status: 'Paid',
    total: 809.98,
    currency: 'AOA',
    exchangeRate: 1,
    date: '2026-02-18'
  }
];

const INITIAL_ORDER_ITEMS: OrderItem[] = [
  {
    id: 'item-1',
    orderId: 'ord-1001',
    productId: 'prod-3',
    productName: 'Sony WH-1000XM4 ANC',
    productImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    price: 249.99,
    quantity: 1
  },
  {
    id: 'item-2',
    orderId: 'ord-1002',
    productId: 'prod-5',
    productName: 'Bose SoundLink Revolve+',
    productImage: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80',
    price: 199.99,
    quantity: 2
  },
  {
    id: 'item-3',
    orderId: 'ord-1002',
    productId: 'prod-7',
    productName: 'iPad Air M2',
    productImage: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&auto=format&fit=crop&q=80',
    price: 409.99,
    quantity: 1
  }
];

// Helper to initialize local storage
export function initializeDatabase() {
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify(INITIAL_USERS));
  } else {
    // Ensure admin user has correct password
    const users: User[] = JSON.parse(localStorage.getItem('users') || '[]');
    const adminIdx = users.findIndex(u => u.role === 'admin');
    if (adminIdx !== -1) {
      users[adminIdx].email = 'admin@techvibe.pt';
      users[adminIdx].password = '1234';
      localStorage.setItem('users', JSON.stringify(users));
    }
  }
  if (!localStorage.getItem('products')) {
    localStorage.setItem('products', JSON.stringify(INITIAL_PRODUCTS));
  }
  if (!localStorage.getItem('categories')) {
    localStorage.setItem('categories', JSON.stringify(INITIAL_CATEGORIES));
  }
  if (!localStorage.getItem('reviews')) {
    localStorage.setItem('reviews', JSON.stringify(INITIAL_REVIEWS));
  }
  if (!localStorage.getItem('cart')) {
    localStorage.setItem('cart', JSON.stringify([]));
  }
  if (!localStorage.getItem('orders')) {
    localStorage.setItem('orders', JSON.stringify(INITIAL_ORDERS));
  }
  if (!localStorage.getItem('order_items')) {
    localStorage.setItem('order_items', JSON.stringify(INITIAL_ORDER_ITEMS));
  }
  if (!localStorage.getItem('favorites')) {
    localStorage.setItem('favorites', JSON.stringify([]));
  }
  if (!localStorage.getItem('activity_logs')) {
    localStorage.setItem('activity_logs', JSON.stringify([]));
  }
}

// Ensure database is set up
initializeDatabase();

// Database Query Helpers
export const db = {
  // Users
  getUsers: (): User[] => JSON.parse(localStorage.getItem('users') || '[]'),
  saveUsers: (users: User[]) => localStorage.setItem('users', JSON.stringify(users)),
  
  // Products
  getProducts: (): Product[] => JSON.parse(localStorage.getItem('products') || '[]'),
  saveProducts: (products: Product[]) => localStorage.setItem('products', JSON.stringify(products)),
  
  // Categories
  getCategories: (): Category[] => JSON.parse(localStorage.getItem('categories') || '[]'),
  
  // Reviews
  getReviews: (): Review[] => JSON.parse(localStorage.getItem('reviews') || '[]'),
  saveReviews: (reviews: Review[]) => localStorage.setItem('reviews', JSON.stringify(reviews)),
  
  // Cart
  getCart: (): CartItem[] => JSON.parse(localStorage.getItem('cart') || '[]'),
  saveCart: (cart: CartItem[]) => localStorage.setItem('cart', JSON.stringify(cart)),
  
  // Orders
  getOrders: (): Order[] => JSON.parse(localStorage.getItem('orders') || '[]'),
  saveOrders: (orders: Order[]) => localStorage.setItem('orders', JSON.stringify(orders)),
  
  // Order Items
  getOrderItems: (): OrderItem[] => JSON.parse(localStorage.getItem('order_items') || '[]'),
  saveOrderItems: (items: OrderItem[]) => localStorage.setItem('order_items', JSON.stringify(items)),
  
  // Favorites
  getFavorites: (): Favorite[] => JSON.parse(localStorage.getItem('favorites') || '[]'),
  saveFavorites: (favs: Favorite[]) => localStorage.setItem('favorites', JSON.stringify(favs)),

  // Activity Logs
  getActivityLogs: (): ActivityLog[] => JSON.parse(localStorage.getItem('activity_logs') || '[]'),
  saveActivityLogs: (logs: ActivityLog[]) => localStorage.setItem('activity_logs', JSON.stringify(logs))
};

// Database Operations (CRUD)
export const dbOperations = {
  // Authentication
  login: (email: string, password: string): { success: boolean; user?: User; error?: string } => {
    const users = db.getUsers();
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!found) {
      return { success: false, error: 'Email não encontrado / Email not found' };
    }
    if (found.password !== password) {
      return { success: false, error: 'Senha incorreta / Incorrect password' };
    }
    // Return copy without password for safety
    const { password: _, ...safeUser } = found;
    return { success: true, user: safeUser as User };
  },

  register: (name: string, email: string, password: string, phone: string, address: string): { success: boolean; error?: string } => {
    const users = db.getUsers();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { success: false, error: 'Este email já está registado / This email is already registered' };
    }
    const newUser: User = {
      id: `u-${Date.now()}`,
      name,
      email,
      password,
      role: 'client',
      phone: phone || '',
      address: address || '',
      joinedDate: new Date().toISOString().split('T')[0]
    };
    users.push(newUser);
    db.saveUsers(users);
    return { success: true };
  },

  recoverPassword: (email: string): { success: boolean; error?: string; tempPass?: string } => {
    const users = db.getUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIndex === -1) {
      return { success: false, error: 'Email não registado / Email not registered' };
    }
    // Simulate setting a new temporary password
    const tempPass = 'Loja' + Math.floor(1000 + Math.random() * 9000);
    users[userIndex].password = tempPass;
    db.saveUsers(users);
    return { success: true, tempPass };
  },

  updateUserProfile: (userId: string, updatedData: Partial<User>): { success: boolean; user?: User } => {
    const users = db.getUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) return { success: false };
    
    users[idx] = { ...users[idx], ...updatedData };
    db.saveUsers(users);
    
    const { password, ...safeUser } = users[idx];
    return { success: true, user: safeUser as User };
  },

  // Products CRUD
  createProduct: (product: Omit<Product, 'id' | 'rating'>): Product => {
    const products = db.getProducts();
    const newProduct: Product = {
      ...product,
      id: `prod-${Date.now()}`,
      rating: 5.0
    };
    products.push(newProduct);
    db.saveProducts(products);
    return newProduct;
  },

  updateProduct: (productId: string, updatedData: Partial<Product>): boolean => {
    const products = db.getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx === -1) return false;
    products[idx] = { ...products[idx], ...updatedData };
    db.saveProducts(products);
    return true;
  },

  deleteProduct: (productId: string): boolean => {
    const products = db.getProducts();
    const filtered = products.filter(p => p.id !== productId);
    if (filtered.length === products.length) return false;
    db.saveProducts(filtered);
    
    // Cascading delete on reviews and favorites
    const reviews = db.getReviews().filter(r => r.productId !== productId);
    db.saveReviews(reviews);
    const favorites = db.getFavorites().filter(f => f.productId !== productId);
    db.saveFavorites(favorites);
    
    return true;
  },

  addReview: (productId: string, userName: string, rating: number, comment: string): Review => {
    const reviews = db.getReviews();
    const newReview: Review = {
      id: `rev-${Date.now()}`,
      productId,
      userName,
      rating,
      comment,
      date: new Date().toISOString().split('T')[0]
    };
    reviews.push(newReview);
    db.saveReviews(reviews);

    // Recompute product overall rating average
    const productReviews = reviews.filter(r => r.productId === productId);
    const totalRating = productReviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = parseFloat((totalRating / productReviews.length).toFixed(1));
    
    dbOperations.updateProduct(productId, { rating: averageRating });

    return newReview;
  },

  // Cart Operations
  getCartItems: (userId: string) => {
    const cart = db.getCart();
    return cart.filter(item => item.userId === userId);
  },

  addToCart: (userId: string, productId: string, quantity: number = 1): CartItem[] => {
    const cart = db.getCart();
    const existingIdx = cart.findIndex(item => item.userId === userId && item.productId === productId);
    
    // Check product stock
    const products = db.getProducts();
    const product = products.find(p => p.id === productId);
    const maxStock = product ? product.stock : 99;

    if (existingIdx !== -1) {
      const newQty = Math.min(cart[existingIdx].quantity + quantity, maxStock);
      cart[existingIdx].quantity = newQty;
    } else {
      cart.push({ userId, productId, quantity: Math.min(quantity, maxStock) });
    }
    db.saveCart(cart);
    return cart.filter(item => item.userId === userId);
  },

  updateCartQuantity: (userId: string, productId: string, quantity: number): CartItem[] => {
    const cart = db.getCart();
    const existingIdx = cart.findIndex(item => item.userId === userId && item.productId === productId);
    
    if (existingIdx !== -1) {
      const products = db.getProducts();
      const product = products.find(p => p.id === productId);
      const maxStock = product ? product.stock : 99;
      
      if (quantity <= 0) {
        // Remove item if quantity is zero or less
        return dbOperations.removeFromCart(userId, productId);
      }
      
      cart[existingIdx].quantity = Math.min(quantity, maxStock);
      db.saveCart(cart);
    }
    return cart.filter(item => item.userId === userId);
  },

  removeFromCart: (userId: string, productId: string): CartItem[] => {
    let cart = db.getCart();
    cart = cart.filter(item => !(item.userId === userId && item.productId === productId));
    db.saveCart(cart);
    return cart.filter(item => item.userId === userId);
  },

  clearCart: (userId: string) => {
    const cart = db.getCart();
    const filtered = cart.filter(item => item.userId !== userId);
    db.saveCart(filtered);
  },

  // Favorites
  getFavoritesForUser: (userId: string): string[] => {
    const favs = db.getFavorites();
    return favs.filter(f => f.userId === userId).map(f => f.productId);
  },

  toggleFavorite: (userId: string, productId: string): string[] => {
    const favs = db.getFavorites();
    const existingIdx = favs.findIndex(f => f.userId === userId && f.productId === productId);
    if (existingIdx !== -1) {
      favs.splice(existingIdx, 1);
    } else {
      favs.push({ userId, productId });
    }
    db.saveFavorites(favs);
    return favs.filter(f => f.userId === userId).map(f => f.productId);
  },

  // Orders and Checkout
  createOrderFromCart: (
    userId: string, 
    shippingData: { name: string; email: string; phone: string; address: string; paymentMethod: Order['paymentMethod'] },
    currency: 'AOA' | 'USD' | 'EUR',
    exchangeRate: number
  ): { success: boolean; orderId?: string; error?: string } => {
    const cart = db.getCart().filter(item => item.userId === userId);
    if (cart.length === 0) return { success: false, error: 'O carrinho está vazio / The cart is empty' };

    const products = db.getProducts();
    
    // Check stocks before creating the order
    for (const item of cart) {
      const prod = products.find(p => p.id === item.productId);
      if (!prod) return { success: false, error: 'Um produto no carrinho já não existe / A product in the cart no longer exists' };
      if (prod.stock < item.quantity) {
        return { 
          success: false, 
          error: `Stock insuficiente para ${prod.name}. Apenas restam ${prod.stock} unidades. / Insufficient stock for ${prod.name}. Only ${prod.stock} units left.` 
        };
      }
    }

    // Deduct stocks
    const updatedProducts = products.map(prod => {
      const cartItem = cart.find(item => item.productId === prod.id);
      if (cartItem) {
        return { ...prod, stock: prod.stock - cartItem.quantity };
      }
      return prod;
    });
    db.saveProducts(updatedProducts);

    // Calculate details
    let totalInEur = 0;
    const itemsToCreate: Omit<OrderItem, 'id' | 'orderId'>[] = [];

    cart.forEach(item => {
      const prod = products.find(p => p.id === item.productId)!;
      const itemPriceConverted = parseFloat((prod.price * exchangeRate).toFixed(2));
      totalInEur += prod.price * item.quantity;
      
      itemsToCreate.push({
        productId: prod.id,
        productName: prod.name,
        productImage: prod.image,
        price: itemPriceConverted,
        quantity: item.quantity
      });
    });

    const totalConverted = parseFloat((totalInEur * exchangeRate).toFixed(2));
    const orderId = `ord-${1000 + Math.floor(Math.random() * 9000)}`;

    const newOrder: Order = {
      id: orderId,
      userId,
      name: shippingData.name,
      email: shippingData.email,
      phone: shippingData.phone,
      shippingAddress: shippingData.address,
      paymentMethod: shippingData.paymentMethod,
      status: 'Pending',
      total: totalConverted,
      currency,
      exchangeRate,
      date: new Date().toISOString().split('T')[0]
    };

    // Save order
    const orders = db.getOrders();
    orders.unshift(newOrder); // Add to beginning
    db.saveOrders(orders);

    // Save order items
    const allOrderItems = db.getOrderItems();
    const formattedItems: OrderItem[] = itemsToCreate.map((item, index) => ({
      ...item,
      id: `item-${Date.now()}-${index}`,
      orderId
    }));
    db.saveOrderItems([...formattedItems, ...allOrderItems]);

    // Clear cart
    dbOperations.clearCart(userId);

    return { success: true, orderId };
  },

  updateOrderStatus: (orderId: string, status: Order['status']): boolean => {
    const orders = db.getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return false;
    orders[idx].status = status;
    db.saveOrders(orders);
    return true;
  },

  // Activity Log
  logActivity: (userId: string, userName: string, action: string, entity: string, entityId: string, details: string): ActivityLog => {
    const logs = db.getActivityLogs();
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      userId,
      userName,
      action,
      entity,
      entityId,
      details,
      timestamp: new Date().toISOString(),
      ip: '192.168.1.' + Math.floor(Math.random() * 255)
    };
    logs.unshift(newLog);
    if (logs.length > 200) logs.length = 200;
    db.saveActivityLogs(logs);
    return newLog;
  }
};

// External API integration: Frankfurter Currency Converter API
// Fallback local rates if API goes offline
const DEFAULT_EXCHANGE_RATES = {
  AOA: 825.5,
  USD: 1.0,
  EUR: 0.92
};

export async function fetchExchangeRates(): Promise<{ AOA: number; USD: number; EUR: number }> {
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=AOA,EUR');
    if (!res.ok) throw new Error('API request failed');
    const data = await res.json();
    return {
      USD: 1.0,
      AOA: data.rates.AOA || DEFAULT_EXCHANGE_RATES.AOA,
      EUR: data.rates.EUR || DEFAULT_EXCHANGE_RATES.EUR
    };
  } catch (err) {
    console.warn('Could not fetch exchange rates from API, using cached fallback:', err);
    return DEFAULT_EXCHANGE_RATES;
  }
}
