CREATE DATABASE IF NOT EXISTS billify_db;
USE billify_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('Admin', 'Cashier') NOT NULL DEFAULT 'Cashier',
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed default users
-- Admin: admin / admin123
-- Cashier: cashier / cashier123
INSERT INTO users (username, password_hash, full_name, role, status) VALUES 
('admin', '$2b$12$wR7Q2k8y1gHk5rA8d9K9ee1.BvK1f2.dC2.jD5dG8/gK1gHk5rA8d', 'Administrator', 'Admin', 'Active')
ON DUPLICATE KEY UPDATE id=id;

INSERT INTO users (username, password_hash, full_name, role, status) VALUES 
('cashier', '$2b$12$wR7Q2k8y1gHk5rA8d9K9ee1.BvK1f2.dC2.jD5dG8/gK1gHk5rA8d', 'Cashier User', 'Cashier', 'Active')
ON DUPLICATE KEY UPDATE id=id;

-- 2. Products Table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    brand VARCHAR(100) DEFAULT NULL,
    size VARCHAR(20) DEFAULT NULL,
    color VARCHAR(50) DEFAULT NULL,
    selling_price DECIMAL(10, 2) NOT NULL,
    barcode_number VARCHAR(100) NOT NULL UNIQUE,
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    stock_quantity INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial clothing products
INSERT INTO products (name, category, brand, size, color, selling_price, barcode_number, status, stock_quantity) VALUES
('Kanchipuram Pure Silk Saree', 'Saree', 'Dhanalakshimi', 'Free Size', 'Maroon & Gold', 8500.00, 'SILK8500', 'Active', 50),
('Banarasi Silk Saree', 'Saree', 'Dhanalakshimi', 'Free Size', 'Royal Blue', 6500.00, 'BANARASI65', 'Active', 30),
('Designer Cotton Saree', 'Saree', 'Local Craft', 'Free Size', 'Green & Yellow', 1800.00, 'COTTON180', 'Active', 100),
('Premium Linen Shirt', 'Shirt', 'Louis Philippe', 'L', 'White', 2499.00, 'SHIRT9901', 'Active', 45),
('Classic Slim Fit Denim', 'Garments', 'Levi\'s', '32', 'Dark Blue', 3200.00, 'DENIM3200', 'Active', 60),
('Kids Silk Dhoti Set', 'Kids', 'Dhanalakshimi', '24', 'Cream', 1200.00, 'KIDS1200', 'Active', 25)
ON DUPLICATE KEY UPDATE id=id;

-- 3. Bills Table
CREATE TABLE IF NOT EXISTS bills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_number VARCHAR(50) NOT NULL UNIQUE,
    subtotal DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    gst_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_mode ENUM('Cash', 'UPI', 'Card') NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 4. Bill Items Table
CREATE TABLE IF NOT EXISTS bill_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- 5. Returns Table
CREATE TABLE IF NOT EXISTS returns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    return_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    refund_amount DECIMAL(10, 2) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    user_id INT NOT NULL,
    returned_items JSON NOT NULL,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 6. Settings Table
CREATE TABLE IF NOT EXISTS settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_name VARCHAR(150) NOT NULL DEFAULT 'Sri Dhanalakshimi Silks',
    address VARCHAR(255) NOT NULL DEFAULT '123 Silk Street, Kanchipuram, Tamil Nadu - 631501',
    phone VARCHAR(20) NOT NULL DEFAULT '+91 98765 43210',
    gst_number VARCHAR(20) NOT NULL DEFAULT '33AAAAA1111A1Z1',
    default_gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
    receipt_header_msg VARCHAR(255) NOT NULL DEFAULT 'Welcome to Sri Dhanalakshimi Silks!',
    receipt_footer_msg VARCHAR(255) NOT NULL DEFAULT 'Thank you for shopping with us! Please visit again.'
);

-- Seed settings
INSERT INTO settings (id, shop_name, address, phone, gst_number, default_gst_rate, receipt_header_msg, receipt_footer_msg)
VALUES (1, 'Sri Dhanalakshimi Silks', '123 Silk Street, Kanchipuram, Tamil Nadu - 631501', '+91 98765 43210', '33AAAAA1111A1Z1', 5.00, 'Welcome to Sri Dhanalakshimi Silks!', 'Thank you for shopping with us! Please visit again.')
ON DUPLICATE KEY UPDATE id=id;
