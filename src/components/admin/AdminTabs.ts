// Admin Panel Components and Types

export interface AdminTab {
  id: string;
  labelPt: string;
  labelEn: string;
  icon: string;
}

export const adminTabs: AdminTab[] = [
  { id: 'dashboard', labelPt: 'Painel Principal', labelEn: 'Dashboard', icon: 'TrendingUp' },
  { id: 'products', labelPt: 'Produtos', labelEn: 'Products', icon: 'Cpu' },
  { id: 'orders', labelPt: 'Encomendas', labelEn: 'Orders', icon: 'ShoppingBag' },
  { id: 'users', labelPt: 'Utilizadores', labelEn: 'Users', icon: 'Users' },
  { id: 'reviews', labelPt: 'Avaliações', labelEn: 'Reviews', icon: 'Star' },
  { id: 'database', labelPt: 'Base de Dados', labelEn: 'Database', icon: 'Database' },
  { id: 'reports', labelPt: 'Relatórios', labelEn: 'Reports', icon: 'FileSpreadsheet' },
  { id: 'settings', labelPt: 'Definições', labelEn: 'Settings', icon: 'Settings' },
];
