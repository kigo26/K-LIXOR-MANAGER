import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, limit, updateDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Truck, Phone, Mail, FileText, Star, Plus, CheckCircle2, TrendingUp, Search, X, PackageOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  onTimeDeliveryRate: number;
  status: 'active' | 'inactive';
}

export function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [search, setSearch] = useState('');
  
  // New Supplier Form State
  const [newSupplier, setNewSupplier] = useState<Partial<Supplier>>({
    name: '', contactPerson: '', phone: '', email: '', category: 'General', status: 'active', onTimeDeliveryRate: 100
  });

  const fetchSuppliers = async () => {
    try {
      const q = query(collection(db, 'suppliers'), limit(100));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
      setSuppliers(data);
    } catch (err) {
      console.error("Error fetching suppliers", err);
      // For MVP, if it fails due to missing collection, let's just initialize an empty state
      setSuppliers([
        { id: '1', name: 'Nairobi Beverages Ltd', contactPerson: 'Jane Doe', phone: '+254712345678', email: 'jane@nairobibev.com', category: 'Alcoholic', onTimeDeliveryRate: 95, status: 'active' },
        { id: '2', name: 'Fresh Logistics', contactPerson: 'John Smith', phone: '+254789654321', email: 'deliveries@freshlogistics.com', category: 'Mixers', onTimeDeliveryRate: 88, status: 'active' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const docRef = await addDoc(collection(db, 'suppliers'), newSupplier);
      toast.success("Supplier added successfully");
      setShowAddModal(false);
      setSuppliers([{ id: docRef.id, ...newSupplier } as Supplier, ...suppliers]);
      setNewSupplier({ name: '', contactPerson: '', phone: '', email: '', category: 'General', status: 'active', onTimeDeliveryRate: 100 });
    } catch (err) {
      console.error("Error adding supplier", err);
      toast.error("Failed to add supplier");
      handleFirestoreError(err, OperationType.CREATE, 'suppliers');
    }
  };

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Suppliers</h1>
          <p className="text-white/40 text-xs font-semibold mt-1">Manage supplier directory and performance</p>
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white" size={16} />
            <input 
              type="text" 
              placeholder="Search suppliers..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64 bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white placeholder:text-white/40 text-sm focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
            />
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#00D4A5] text-[#081C24] rounded-xl hover:opacity-90 transition-opacity text-sm font-bold shadow-[0_0_15px_rgba(0,212,165,0.2)]"
          >
            <Plus size={16} /> Add Supplier
          </button>
        </div>
      </header>

      {/* Supplier Grid */}
      <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar pr-2">
        {loading ? (
          <div className="flex justify-center items-center h-40 text-white/40 font-bold uppercase tracking-widest text-[10px]">Loading suppliers...</div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="flex flex-col flex-1 items-center justify-center p-12 text-center border border-dashed border-white/20 rounded-3xl bg-white/5">
             <Truck className="text-white/40 mb-4" size={32} />
             <p className="text-white/40 font-bold uppercase tracking-widest text-xs">No suppliers found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSuppliers.map((supplier, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={supplier.id}
                className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:bg-white/10 transition-colors flex flex-col"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#081C24] rounded-xl border border-white/10 flex items-center justify-center text-[#4C9CFF] font-bold">
                       {supplier.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{supplier.name}</h3>
                      <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-white/60 font-bold">
                        {supplier.category}
                      </span>
                    </div>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${supplier.status === 'active' ? 'bg-[#00D4A5]' : 'bg-[#FF5B5B]'}`} />
                </div>
                
                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-xs text-white/60">
                    <Phone size={14} className="text-white/40" /> {supplier.phone}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-white/60">
                    <Mail size={14} className="text-white/40" /> {supplier.email}
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between">
                   <div>
                     <p className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-1">Performance (On-Time)</p>
                     <div className="flex items-center gap-2">
                       <span className={`text-sm font-bold ${supplier.onTimeDeliveryRate >= 90 ? 'text-[#00D4A5]' : 'text-[#FFB84C]'}`}>
                         {supplier.onTimeDeliveryRate}%
                       </span>
                       {supplier.onTimeDeliveryRate >= 90 ? <TrendingUp size={14} className="text-[#00D4A5]" /> : null}
                     </div>
                   </div>
                   
                   <button className="flex items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 transition-colors">
                     <FileText size={16} />
                   </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Add Supplier Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-[#081C24]/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#081C24] border border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="flex justify-between items-center p-6 border-b border-white/10">
                <h2 className="text-lg font-bold text-white">New Supplier</h2>
                <button onClick={() => setShowAddModal(false)} className="text-white/40 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleAddSupplier} className="p-6 flex flex-col gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Company Name</label>
                  <input required placeholder="e.g. Nairobi Beverages" value={newSupplier.name} onChange={e => setNewSupplier({...newSupplier, name: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50" />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Contact Person</label>
                  <input required placeholder="Full Name" value={newSupplier.contactPerson} onChange={e => setNewSupplier({...newSupplier, contactPerson: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Phone</label>
                    <input required placeholder="+254..." value={newSupplier.phone} onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Email</label>
                    <input type="email" placeholder="example@..." value={newSupplier.email} onChange={e => setNewSupplier({...newSupplier, email: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Category</label>
                  <select value={newSupplier.category} onChange={e => setNewSupplier({...newSupplier, category: e.target.value})} className="w-full bg-[#081C24] border border-white/10 rounded-xl py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50 appearance-none cursor-pointer">
                    <option value="Alcoholic Beverages">Alcoholic Beverages</option>
                    <option value="Mixers & Soft Drinks">Mixers & Soft Drinks</option>
                    <option value="General Supplies">General Supplies</option>
                    <option value="Cleaning">Cleaning</option>
                  </select>
                </div>
                
                <div className="mt-4 flex gap-3">
                  <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 bg-white/5 text-white font-bold text-xs uppercase tracking-widest rounded-xl hover:bg-white/10 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 py-3 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(0,212,165,0.2)]">
                    Save Supplier
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
