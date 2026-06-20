import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, getDocs, query, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Receipt, Plus, Upload, DollarSign, Calendar, Tag, FileText, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Expense } from '../types';

const CATEGORIES = [
  'Rent', 'Electricity', 'Water', 'Salary', 'Transport', 
  'Cleaning', 'Maintenance', 'Internet', 'Tax', 'Miscellaneous'
];

export function Expenses() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Form State
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      // For MVP, just fetching recent expenses
      const q = query(collection(db, 'expenses'), limit(50));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Expense));
      // Sort in memory since we might not have the index
      data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setExpenses(data);
    } catch (err) {
      console.error("Error fetching expenses", err);
      handleFirestoreError(err, OperationType.GET, 'expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category || !date) return;
    
    setIsSubmitting(true);
    try {
      const newExpense = {
        amount: parseFloat(amount),
        category,
        date,
        description,
        status: 'pending',
        addedBy: user?.id || 'unknown',
        receiptImage: receiptImage // Storing base64 string directly for MVP
      };
      
      const docRef = await addDoc(collection(db, 'expenses'), newExpense);
      
      toast.success("Expense recorded successfully");
      setShowForm(false);
      setAmount('');
      setDescription('');
      setReceiptImage(null);
      
      // Update local state
      setExpenses([{ id: docRef.id, ...newExpense } as Expense, ...expenses]);
    } catch (err) {
      console.error("Error adding expense", err);
      toast.error("Failed to record expense");
      handleFirestoreError(err, OperationType.CREATE, 'expenses');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Expenses</h1>
          <p className="text-white/40 text-xs font-semibold mt-1">Track rent, utilities, and daily costs</p>
        </div>
        
        <button 
          onClick={() => setShowForm(!showForm)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-bold shadow-[0_0_15px_rgba(0,212,165,0.2)] ${showForm ? 'bg-white/10 text-white shadow-none' : 'bg-[#00D4A5] text-[#081C24] hover:opacity-90'}`}
        >
          {showForm ? 'Cancel Entry' : <><Plus size={16} /> Record Expense</>}
        </button>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Form Section */}
        <AnimatePresence>
          {showForm && (
            <motion.div 
              initial={{ opacity: 0, x: -20, width: 0 }}
              animate={{ opacity: 1, x: 0, width: '100%', maxWidth: '400px' }}
              exit={{ opacity: 0, x: -20, width: 0 }}
              className="shrink-0 overflow-y-auto custom-scrollbar"
            >
              <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
                <h3 className="text-lg font-bold text-white mb-2">New Expense</h3>
                
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Amount (KES)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white" size={16} />
                    <input 
                      type="number" 
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D4A5]/50 transition-colors font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Category</label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white" size={16} />
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-[#00D4A5]/50 transition-colors appearance-none"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c} className="bg-[#081C24]">{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white" size={16} />
                    <input 
                      type="date" 
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Description</label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 opacity-40 text-white" size={16} />
                    <textarea 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What was this for?"
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D4A5]/50 transition-colors min-h-[80px] resize-none"
                    />
                  </div>
                </div>

                <div className="space-y-1 mt-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">Receipt Image</label>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-4 transition-colors cursor-pointer ${receiptImage ? 'border-[#00D4A5]/40 bg-[#00D4A5]/5' : 'border-white/20 hover:border-[#00D4A5]/40 hover:bg-white/5'}`}
                  >
                    {receiptImage ? (
                      <div className="flex flex-col items-center">
                        <CheckCircle2 className="text-[#00D4A5] mb-2" size={24} />
                        <span className="text-xs text-[#00D4A5] font-bold uppercase tracking-widest">Image Attached</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <Upload className="text-white/40 mb-2" size={24} />
                        <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest text-center">Tap to upload receipt</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      className="hidden" 
                      onChange={handleImageUpload}
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(0,212,165,0.2)] disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Expense'}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* List Section */}
        <div className="flex-1 overflow-auto rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm relative">
          {loading ? (
            <div className="flex justify-center items-center h-full text-white/40 font-bold uppercase tracking-widest text-[10px]">Loading expenses...</div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-[#081C24]/80 text-[10px] uppercase tracking-widest text-white/40 sticky top-0 z-10 backdrop-blur-md">
                <tr>
                  <th className="px-6 py-4 font-bold">Details</th>
                  <th className="px-6 py-4 font-bold">Category</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold text-right">Amount</th>
                  <th className="px-6 py-4 font-bold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-white/40">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((expense, i) => (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.05, 0.5) }}
                      key={expense.id} 
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="text-white font-bold max-w-[200px] truncate">{expense.description || 'No description'}</p>
                        <p className="text-[10px] text-white/40 mt-0.5 uppercase tracking-widest flex items-center gap-1">
                          {expense.receiptImage && <Receipt size={10} className="text-[#00D4A5]" />}
                          {expense.addedBy === user?.id ? 'Added by you' : 'Added by staff'}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-white/60">
                        <span className="bg-white/5 border border-white/10 px-2 py-1 rounded text-xs">
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-white/40 font-mono text-xs">{expense.date}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-[#FF5B5B] font-bold">
                          KES {expense.amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          expense.status === 'approved' ? 'bg-[#00D4A5]/10 text-[#00D4A5]' :
                          expense.status === 'rejected' ? 'bg-[#FF5B5B]/10 text-[#FF5B5B]' :
                          'bg-[#FFB84C]/10 text-[#FFB84C]'
                        }`}>
                          {expense.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
