// Client-Side Mock Database using localStorage

const KEY_PRODUCTS = 'billify_products';
const KEY_BILLS = 'billify_bills';
const KEY_RETURNS = 'billify_returns';
const KEY_SETTINGS = 'billify_settings';
const KEY_USERS = 'billify_users';

const INITIAL_SETTINGS = {
  id: 1,
  shop_name: 'Sri Dhanalakshimi Silks',
  address: '123 Silk Street, Kanchipuram, Tamil Nadu - 631501',
  phone: '+91 98765 43210',
  gst_number: '33AAAAA1111A1Z1',
  default_gst_rate: 5.00,
  receipt_header_msg: 'Welcome to Sri Dhanalakshimi Silks!',
  receipt_footer_msg: 'Thank you for shopping with us! Please visit again.'
};

const INITIAL_USERS = [
  { id: 1, username: 'admin', full_name: 'Administrator', role: 'Admin', status: 'Active', password: 'admin123' },
  { id: 2, username: 'cashier', full_name: 'Cashier User', role: 'Cashier', status: 'Active', password: 'cashier123' }
];

const INITIAL_PRODUCTS = [
  { id: 1, name: 'Kanchipuram Pure Silk Saree', category: 'Saree', brand: 'Dhanalakshimi', size: 'Free Size', color: 'Maroon & Gold', selling_price: 8500.00, barcode_number: 'SILK8500', status: 'Active', stock_quantity: 50 },
  { id: 2, name: 'Banarasi Silk Saree', category: 'Saree', brand: 'Dhanalakshimi', size: 'Free Size', color: 'Royal Blue', selling_price: 6500.00, barcode_number: 'BANARASI65', status: 'Active', stock_quantity: 30 },
  { id: 3, name: 'Designer Cotton Saree', category: 'Saree', brand: 'Local Craft', size: 'Free Size', color: 'Green & Yellow', selling_price: 1800.00, barcode_number: 'COTTON180', status: 'Active', stock_quantity: 100 },
  { id: 4, name: 'Premium Linen Shirt', category: 'Shirt', brand: 'Louis Philippe', size: 'L', color: 'White', selling_price: 2499.00, barcode_number: 'SHIRT9901', status: 'Active', stock_quantity: 45 },
  { id: 5, name: 'Classic Slim Fit Denim', category: 'Garments', brand: 'Levi\'s', size: '32', color: 'Dark Blue', selling_price: 3200.00, barcode_number: 'DENIM3200', status: 'Active', stock_quantity: 60 },
  { id: 6, name: 'Kids Silk Dhoti Set', category: 'Kids', brand: 'Dhanalakshimi', size: '24', color: 'Cream', selling_price: 1200.00, barcode_number: 'KIDS1200', status: 'Active', stock_quantity: 25 }
];

// Helper to get past dates relative to today
const getPastDateStr = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
};

const INITIAL_BILLS = [
  {
    id: 1,
    bill_number: 'SDS-20260620-0001',
    subtotal: 10300.00,
    discount: 500.00,
    gst_amount: 490.00,
    total_amount: 10290.00,
    payment_mode: 'UPI',
    user_id: 2,
    created_at: getPastDateStr(2),
    user: { full_name: 'Cashier User' },
    items: [
      { id: 1, bill_id: 1, product_id: 1, quantity: 1, unit_price: 8500.00, discount: 0, total_price: 8500.00, product: { name: 'Kanchipuram Pure Silk Saree', barcode_number: 'SILK8500' } },
      { id: 2, bill_id: 1, product_id: 3, quantity: 1, unit_price: 1800.00, discount: 0, total_price: 1800.00, product: { name: 'Designer Cotton Saree', barcode_number: 'COTTON180' } }
    ]
  },
  {
    id: 2,
    bill_number: 'SDS-20260621-0001',
    subtotal: 4998.00,
    discount: 0,
    gst_amount: 249.90,
    total_amount: 5247.90,
    payment_mode: 'Cash',
    user_id: 2,
    created_at: getPastDateStr(1),
    user: { full_name: 'Cashier User' },
    items: [
      { id: 3, bill_id: 2, product_id: 4, quantity: 2, unit_price: 2499.00, discount: 0, total_price: 4998.00, product: { name: 'Premium Linen Shirt', barcode_number: 'SHIRT9901' } }
    ]
  },
  {
    id: 3,
    bill_number: 'SDS-20260622-0001',
    subtotal: 6500.00,
    discount: 300.00,
    gst_amount: 310.00,
    total_amount: 6510.00,
    payment_mode: 'Card',
    user_id: 1,
    created_at: getPastDateStr(0),
    user: { full_name: 'Administrator' },
    items: [
      { id: 4, bill_id: 3, product_id: 2, quantity: 1, unit_price: 6500.00, discount: 0, total_price: 6500.00, product: { name: 'Banarasi Silk Saree', barcode_number: 'BANARASI65' } }
    ]
  }
];

// Initialize Mock database
const initializeDB = () => {
  if (!localStorage.getItem(KEY_SETTINGS)) {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(INITIAL_SETTINGS));
  }
  if (!localStorage.getItem(KEY_USERS)) {
    localStorage.setItem(KEY_USERS, JSON.stringify(INITIAL_USERS));
  }
  if (!localStorage.getItem(KEY_PRODUCTS)) {
    localStorage.setItem(KEY_PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
  }
  if (!localStorage.getItem(KEY_BILLS)) {
    localStorage.setItem(KEY_BILLS, JSON.stringify(INITIAL_BILLS));
  }
  if (!localStorage.getItem(KEY_RETURNS)) {
    localStorage.setItem(KEY_RETURNS, JSON.stringify([]));
  }
};

initializeDB();

export const mockDB = {
  // Settings
  getSettings: () => {
    return JSON.parse(localStorage.getItem(KEY_SETTINGS));
  },
  saveSettings: (settings) => {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
    return settings;
  },

  // Users
  getUsers: () => {
    return JSON.parse(localStorage.getItem(KEY_USERS));
  },
  saveUser: (user) => {
    const users = mockDB.getUsers();
    if (user.id) {
      const index = users.findIndex(u => u.id === user.id);
      users[index] = { ...users[index], ...user };
    } else {
      user.id = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
      users.push(user);
    }
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    return user;
  },
  deleteUser: (id) => {
    let users = mockDB.getUsers();
    users = users.filter(u => u.id !== id);
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
  },
  authenticateUser: (username, password) => {
    const users = mockDB.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) throw new Error("Incorrect username or password");
    if (user.status !== "Active") throw new Error("User account is inactive");
    return user;
  },

  // Products
  getProducts: () => {
    return JSON.parse(localStorage.getItem(KEY_PRODUCTS));
  },
  saveProduct: (product) => {
    const products = mockDB.getProducts();
    
    // Check barcode unique
    const duplicate = products.find(p => p.barcode_number === product.barcode_number && p.id !== product.id);
    if (duplicate) throw new Error("Barcode number already exists.");

    if (product.id) {
      const index = products.findIndex(p => p.id === product.id);
      products[index] = { ...products[index], ...product };
    } else {
      product.id = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
      product.created_at = new Date().toISOString();
      products.push(product);
    }
    localStorage.setItem(KEY_PRODUCTS, JSON.stringify(products));
    return product;
  },
  deleteProduct: (id) => {
    const products = mockDB.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
      // Soft delete by setting Inactive
      products[index].status = "Inactive";
      localStorage.setItem(KEY_PRODUCTS, JSON.stringify(products));
    }
  },

  // Bills
  getBills: () => {
    return JSON.parse(localStorage.getItem(KEY_BILLS));
  },
  saveBill: (billData, currentUser) => {
    const bills = mockDB.getBills();
    const products = mockDB.getProducts();

    // Deduct Stock
    billData.items.forEach(item => {
      const product = products.find(p => p.id === item.product_id);
      if (product) {
        product.stock_quantity = Math.max(0, product.stock_quantity - item.quantity);
      }
    });
    localStorage.setItem(KEY_PRODUCTS, JSON.stringify(products));

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `SDS-${todayStr}-`;
    const count = bills.filter(b => b.bill_number.startsWith(prefix)).length;
    const billNumber = `${prefix}${(count + 1).toString().padStart(4, '0')}`;

    const newBill = {
      id: bills.length > 0 ? Math.max(...bills.map(b => b.id)) + 1 : 1,
      bill_number: billNumber,
      subtotal: parseFloat(billData.subtotal),
      discount: parseFloat(billData.discount),
      gst_amount: parseFloat(billData.gst_amount),
      total_amount: parseFloat(billData.total_amount),
      payment_mode: billData.payment_mode,
      user_id: currentUser.id,
      created_at: new Date().toISOString(),
      user: { full_name: currentUser.full_name },
      items: billData.items.map((item, idx) => {
        const product = products.find(p => p.id === item.product_id);
        return {
          id: idx + 1,
          bill_id: bills.length + 1,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: parseFloat(item.unit_price),
          discount: parseFloat(item.discount || 0),
          total_price: parseFloat(item.total_price),
          product: { name: product?.name || 'Unknown Item', barcode_number: product?.barcode_number }
        };
      })
    };

    bills.unshift(newBill); // Add to beginning
    localStorage.setItem(KEY_BILLS, JSON.stringify(bills));
    return newBill;
  },

  // Returns
  getReturns: () => {
    return JSON.parse(localStorage.getItem(KEY_RETURNS));
  },
  saveReturn: (returnData, currentUser) => {
    const returns = mockDB.getReturns();
    const bills = mockDB.getBills();
    const products = mockDB.getProducts();

    const bill = bills.find(b => b.id === returnData.bill_id);
    if (!bill) throw new Error("Invoice not found.");

    // Update Product Stock
    returnData.returned_items.forEach(item => {
      const product = products.find(p => p.id === item.product_id);
      if (product) {
        product.stock_quantity += item.quantity;
      }
    });
    localStorage.setItem(KEY_PRODUCTS, JSON.stringify(products));

    const newReturn = {
      id: returns.length > 0 ? Math.max(...returns.map(r => r.id)) + 1 : 1,
      bill_id: returnData.bill_id,
      refund_amount: parseFloat(returnData.refund_amount),
      reason: returnData.reason,
      user_id: currentUser.id,
      return_date: new Date().toISOString(),
      returned_items: returnData.returned_items,
      bill: bill,
      user: { full_name: currentUser.full_name }
    };

    returns.unshift(newReturn);
    localStorage.setItem(KEY_RETURNS, JSON.stringify(returns));
    return newReturn;
  }
};
