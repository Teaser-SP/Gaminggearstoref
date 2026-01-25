import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Package, Eye, EyeOff, Save, X, DollarSign, Tag } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  available: boolean;
  description: string;
  imageUrl: string;
  createdAt: string;
}

interface ProductManagementProps {
  onBack: () => void;
}

const categories = ['Keyboards', 'Mouses', 'Headsets', 'Monitors', 'Chairs', 'Controllers', 'Webcams', 'Microphones'];

export function ProductManagement({ onBack }: ProductManagementProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('');
  
  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [available, setAvailable] = useState(true);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = () => {
    try {
      const savedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      setProducts(savedProducts);
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    }
  };

  const saveProducts = (updatedProducts: Product[]) => {
    localStorage.setItem('products', JSON.stringify(updatedProducts));
    setProducts(updatedProducts);
    logActivity('products_updated', { count: updatedProducts.length });
  };

  const logActivity = (action: string, data: any) => {
    const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
    logs.push({
      action,
      data,
      timestamp: new Date().toISOString(),
      admin: 'admin'
    });
    localStorage.setItem('adminLogs', JSON.stringify(logs));
  };

  const resetForm = () => {
    setName('');
    setCategory(categories[0]);
    setPrice('');
    setStock('');
    setAvailable(true);
    setDescription('');
    setImageUrl('');
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSaveProduct = () => {
    if (!name.trim()) {
      toast.error('Please enter product name');
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error('Please enter a valid price');
      return;
    }

    const stockNum = parseInt(stock);
    if (isNaN(stockNum) || stockNum < 0) {
      toast.error('Please enter a valid stock quantity');
      return;
    }

    if (editingId) {
      // Update existing product
      const updatedProducts = products.map(p =>
        p.id === editingId
          ? { ...p, name, category, price: priceNum, stock: stockNum, available, description, imageUrl }
          : p
      );
      saveProducts(updatedProducts);
      logActivity('product_updated', { id: editingId, name });
      toast.success('Product updated successfully!', {
        style: {
          background: '#00ffff',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    } else {
      // Add new product
      const newProduct: Product = {
        id: Date.now().toString(),
        name,
        category,
        price: priceNum,
        stock: stockNum,
        available,
        description,
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400',
        createdAt: new Date().toISOString(),
      };
      saveProducts([...products, newProduct]);
      logActivity('product_created', { id: newProduct.id, name });
      toast.success('Product created successfully!', {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }

    resetForm();
  };

  const handleEditProduct = (product: Product) => {
    setName(product.name);
    setCategory(product.category);
    setPrice(product.price.toString());
    setStock(product.stock.toString());
    setAvailable(product.available);
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setEditingId(product.id);
    setIsAdding(true);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"?`)) {
      const updatedProducts = products.filter(p => p.id !== id);
      saveProducts(updatedProducts);
      logActivity('product_deleted', { id, name });
      toast.success('Product deleted', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }
  };

  const handleToggleAvailability = (id: string) => {
    const updatedProducts = products.map(p =>
      p.id === id ? { ...p, available: !p.available } : p
    );
    saveProducts(updatedProducts);
    logActivity('product_availability_toggled', { id });
    toast.success('Product availability updated', {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
    });
  };

  const filteredProducts = filterCategory
    ? products.filter(p => p.category === filterCategory)
    : products;

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2 flex items-center gap-3">
              <Package className="w-10 h-10 text-blue-500" />
              Product Management
            </h1>
            <p className="text-gray-400 font-inter">Manage inventory, pricing, and availability</p>
          </div>
          <button
            onClick={onBack}
            className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Total Products</p>
            <p className="font-rajdhani text-3xl text-blue-400">{products.length}</p>
          </div>
          <div className="bg-green-900/30 border border-green-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Available</p>
            <p className="font-rajdhani text-3xl text-green-400">{products.filter(p => p.available).length}</p>
          </div>
          <div className="bg-red-900/30 border border-red-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Out of Stock</p>
            <p className="font-rajdhani text-3xl text-red-400">{products.filter(p => p.stock === 0).length}</p>
          </div>
          <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Total Value</p>
            <p className="font-rajdhani text-3xl text-purple-400">
              ${products.reduce((sum, p) => sum + (p.price * p.stock), 0).toFixed(0)}
            </p>
          </div>
        </div>

        {/* Add/Edit Form */}
        {isAdding ? (
          <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 mb-6 border border-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.3)]">
            <h2 className="font-rajdhani text-2xl text-cyan-400 mb-4 flex items-center gap-2">
              <Package className="w-6 h-6" />
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Product Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="e.g., RGB Gaming Keyboard"
                />
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Price (USD)
                </label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="99.99"
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Stock Quantity
                </label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="100"
                  min="0"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-2 font-rajdhani text-lg text-white">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="Product description..."
                  rows={3}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-2 font-rajdhani text-lg text-white">Image URL (optional)</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Availability</label>
                <select
                  value={available ? 'available' : 'unavailable'}
                  onChange={(e) => setAvailable(e.target.value === 'available')}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleSaveProduct}
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 flex items-center justify-center gap-2"
              >
                <Save className="w-5 h-5" />
                {editingId ? 'Update Product' : 'Add Product'}
              </button>
              <button
                onClick={resetForm}
                className="flex-1 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 active:scale-95 flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 flex items-center justify-center gap-2 mb-6"
          >
            <Plus className="w-5 h-5" />
            Add New Product
          </button>
        )}

        {/* Filter */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 mb-6 border border-red-600">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <label className="font-rajdhani text-lg text-white flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Filter by Category:
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="flex-1 p-2 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:outline-none transition-all font-inter"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Products List */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">
            Products ({filteredProducts.length})
          </h2>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 font-inter text-lg">No products found</p>
              <p className="text-gray-500 font-inter text-sm mt-2">Click "Add New Product" to create your first product</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className={`bg-[#222] rounded-lg p-4 border ${
                    product.available && product.stock > 0
                      ? 'border-green-500'
                      : product.stock === 0
                      ? 'border-red-500'
                      : 'border-gray-600'
                  } transition-all hover:shadow-[0_0_10px_rgba(0,255,255,0.3)]`}
                >
                  <div className="flex flex-col lg:flex-row gap-4">
                    {/* Image */}
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full lg:w-32 h-32 object-cover rounded-lg"
                    />

                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div>
                          <h3 className="font-rajdhani text-xl text-white">{product.name}</h3>
                          <p className="text-cyan-400 font-inter text-sm">{product.category}</p>
                        </div>
                        <div className="flex gap-2">
                          <span
                            className={`text-xs font-inter px-2 py-1 rounded ${
                              product.available
                                ? 'bg-green-900/30 text-green-400'
                                : 'bg-gray-700 text-gray-400'
                            }`}
                          >
                            {product.available ? 'Available' : 'Unavailable'}
                          </span>
                          <span
                            className={`text-xs font-inter px-2 py-1 rounded ${
                              product.stock > 10
                                ? 'bg-green-900/30 text-green-400'
                                : product.stock > 0
                                ? 'bg-yellow-900/30 text-yellow-400'
                                : 'bg-red-900/30 text-red-400'
                            }`}
                          >
                            Stock: {product.stock}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-400 font-inter text-sm mb-2">{product.description}</p>
                      <p className="text-yellow-400 font-rajdhani text-xl mb-2">
                        ${product.price.toFixed(2)}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex lg:flex-col gap-2">
                      <button
                        onClick={() => handleToggleAvailability(product.id)}
                        className={`px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 flex items-center gap-2 ${
                          product.available
                            ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        }`}
                      >
                        {product.available ? <EyeOff size={18} /> : <Eye size={18} />}
                        {product.available ? 'Hide' : 'Show'}
                      </button>
                      <button
                        onClick={() => handleEditProduct(product)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-blue-700 active:scale-95 flex items-center gap-2"
                      >
                        <Edit2 size={18} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id, product.name)}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-red-700 active:scale-95 flex items-center gap-2"
                      >
                        <Trash2 size={18} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
