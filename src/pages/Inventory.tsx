import React, { useEffect, useState, useRef } from 'react';
import { collection, getDocs, query, doc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product } from '../types';
import { Search, Filter, Plus, FileDown, MoreVertical, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import Papa from 'papaparse';
import { toast } from 'sonner';

export function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'products')); // Removed orderBy for now if index not ready
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(data);
    } catch (err) {
      console.error("Error fetching products", err);
      handleFirestoreError(err, OperationType.GET, 'products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const seedDatabase = async () => {
    setIsUploading(true);
    try {
      const categories = {
        "Whisky": ["Hunter's Choice", "Johnnie Walker Red", "Johnnie Walker Black", "Jameson", "Grant's", "Jack Daniel's", "J&B", "Black & White", "Richot","Dalas","People","Sweet Berry","People"],
        "Gin": ["Gilbey's", "Gordon's", "Tanqueray", "Bombay Sapphire", "Chrome Gin", "Best Gin"],
        "Vodka": ["Smirnoff", "Kibao Vodka", "Gilbey's Vodka", "Safari Vodka", "Absolut"],
        "Brandy": ["Viceroy", "Richot Brandy", "Hennessy", "Martell", "Rémy Martin"],
        "Rum": ["Captain Morgan", "Bacardi", "Kenya Cane", "Safari Rum"],
        "Beer": ["Tusker", "WhiteCap", "Guinness", "Pilsner", "Balozi", "Summit Lager"],
        "Wines": ["Carlo Rossi", "Four Cousins", "Drostdy-Hof", "Nederburg", "Caprice"],
        "Mixers & Soft Drinks": ["Coca-Cola", "Fanta", "Sprite", "Schweppes", "Minute Maid", "Bottled water"]
      };

      const batch = writeBatch(db);
      let count = 0;

      for (const [category, items] of Object.entries(categories)) {
        for (const item of items) {
          const newProductRef = doc(collection(db, 'products'));
          batch.set(newProductRef, {
            name: item,
            brand: item.split(' ')[0],
            category: category,
            sku: `SKU-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            purchasePrice: Math.floor(Math.random() * 2000) + 150,
            sellingPrice: Math.floor(Math.random() * 2500) + 200,
            currentStock: Math.floor(Math.random() * 50) + 10,
            minStock: 10,
            targetStock: 50,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          count++;
        }
      }

      await batch.commit();
      toast.success(`Successfully added ${count} standard bar products.`);
      fetchProducts();
    } catch (error) {
      console.error("Error seeding products", error);
      toast.error("Failed to seed database.");
      handleFirestoreError(error, OperationType.CREATE, 'products/batch');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const batch = writeBatch(db);
          let count = 0;
          
          results.data.forEach((row: any) => {
            // Check if required fields exist
            if (row.name) {
              const newProductRef = doc(collection(db, 'products'));
              batch.set(newProductRef, {
                name: row.name || 'Unknown Product',
                brand: row.brand || '',
                category: row.category || 'Uncategorized',
                sku: row.sku || `SKU-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
                purchasePrice: Number(row.purchasePrice) || 0,
                sellingPrice: Number(row.sellingPrice) || 0,
                currentStock: Number(row.currentStock) || 0,
                minStock: Number(row.minStock) || 0,
                targetStock: Number(row.targetStock) || 0,
                status: row.status || 'active',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
              count++;
            }
          });

          if (count > 0) {
            await batch.commit();
            toast.success(`Successfully imported ${count} products.`);
            fetchProducts();
          } else {
            toast.error('No valid products found in CSV.');
          }
        } catch (error) {
          console.error("Error importing CSV: ", error);
          toast.error("Failed to import CSV.");
          handleFirestoreError(error, OperationType.CREATE, 'products/batch');
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) {
             fileInputRef.current.value = '';
          }
        }
      },
      error: (error) => {
        console.error("CSV Parse Error", error);
        toast.error("Failed to parse CSV file.");
        setIsUploading(false);
        if (fileInputRef.current) {
             fileInputRef.current.value = '';
        }
      }
    });
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Product Catalog</h1>
          <p className="text-white/40 text-xs font-semibold mt-1">{products.length} items in inventory</p>
        </div>
        
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium">
            <Filter size={16} /> Filter
          </button>
          <a href="/print-qr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium">
            <FileDown size={16} /> Print QRs
          </a>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium">
            <FileDown size={16} /> Export
          </button>
          <input 
             type="file" 
             accept=".csv" 
             className="hidden" 
             ref={fileInputRef} 
             onChange={handleFileUpload}
          />
          <button 
             onClick={() => fileInputRef.current?.click()}
             disabled={isUploading}
             className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium disabled:opacity-50"
          >
            <Upload size={16} /> {isUploading ? 'Importing...' : 'Bulk Import (CSV)'}
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-[#00D4A5] text-[#081C24] rounded-xl hover:opacity-90 transition-opacity text-sm font-bold shadow-[0_0_15px_rgba(0,212,165,0.2)]">
            <Plus size={16} /> Add Product
          </button>
        </div>
      </header>

      <div className="relative shrink-0">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40 text-white" size={18} />
        <input 
          type="text" 
          placeholder="Search by name, SKU, or category..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-full py-3 pl-12 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
        />
      </div>

      <div className="flex-1 overflow-auto rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm">
        {loading ? (
          <div className="flex justify-center items-center h-64 text-white/40 font-bold uppercase tracking-widest text-[10px]">Loading catalog...</div>
        ) : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#081C24]/80 text-[10px] uppercase tracking-widest text-white/40 sticky top-0 z-10 backdrop-blur-md">
              <tr>
                <th className="px-6 py-4 font-medium">Product Name</th>
                <th className="px-6 py-4 font-medium">Category</th>
                <th className="px-6 py-4 font-medium">SKU</th>
                <th className="px-6 py-4 font-medium text-right">In Stock</th>
                <th className="px-6 py-4 font-medium text-right">Price</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    {products.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-6 gap-4">
                        <p className="text-white/40 font-bold uppercase tracking-widest text-xs">Inventory is empty. Setup required.</p>
                        <button 
                           onClick={seedDatabase}
                           disabled={isUploading}
                           className="px-6 py-3 bg-[#4C9CFF]/10 text-[#4C9CFF] rounded-xl font-bold text-sm hover:bg-[#4C9CFF]/20 transition-colors border border-[#4C9CFF]/30 disabled:opacity-50"
                        >
                          {isUploading ? 'Populating...' : 'Auto-Fill Standard Pub Stock'}
                        </button>
                      </div>
                    ) : (
                      <p className="text-white/40">No products found matching your search.</p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product, i) => (
                  <motion.tr 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.05, 0.5) }}
                    key={product.id} className="hover:bg-white/5 transition-colors group"
                  >
                    <td className="px-6 py-4 text-white font-medium">
                      {product.name}
                      <span className="block text-[10px] font-normal text-white/40 mt-0.5">{product.brand}</span>
                    </td>
                    <td className="px-6 py-4 text-white/60">{product.category}</td>
                    <td className="px-6 py-4 text-white/40 font-mono text-[10px]">{product.sku}</td>
                    <td className="px-6 py-4 text-right">
                      <span className={`font-mono ${product.currentStock <= product.minStock ? 'text-[#FF5B5B] font-bold' : 'text-[#00D4A5] font-semibold'}`}>
                        {product.currentStock}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-white/60">KES {product.sellingPrice}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#00D4A5]/10 text-[#00D4A5]">
                        {product.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-white/40 hover:text-white p-1 rounded transition-colors opacity-0 group-hover:opacity-100">
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

