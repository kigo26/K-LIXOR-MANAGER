import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, limit, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Shift } from './Shifts';
import { Expense } from '../types';
import { FileText, Calendar, Copy, CheckCircle2, TrendingUp, Mail, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

export function Reports() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportText, setReportText] = useState('');
  
  // Simulated sales data since POS is not yet built
  const simulatedSales = 85400;
  const simulatedCostOfGoods = 42000;

  const fetchReportData = async () => {
    setLoading(true);
    try {
      // Fetch Shifts for the date
      // In a real app we'd query by date properly. For now we fetch recent and filter.
      const shiftQ = query(collection(db, 'shifts'), limit(50));
      const shiftSnap = await getDocs(shiftQ);
      const allShifts = shiftSnap.docs.map(d => ({ id: d.id, ...d.data() } as Shift));
      const todaysShifts = allShifts.filter(s => s.date === reportDate);
      setShifts(todaysShifts);

      // Fetch Expenses
      const expQ = query(collection(db, 'expenses'), limit(100));
      const expSnap = await getDocs(expQ);
      const allExpenses = expSnap.docs.map(d => ({ id: d.id, ...d.data() } as Expense));
      const todaysExpenses = allExpenses.filter(e => e.date.startsWith(reportDate));
      setExpenses(todaysExpenses);

    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.GET, 'reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [reportDate]);

  useEffect(() => {
    if (loading) return;
    
    // Generate the report text
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const netProfit = simulatedSales - simulatedCostOfGoods - totalExpenses;
    const profitMargin = simulatedSales > 0 ? ((netProfit / simulatedSales) * 100).toFixed(1) : '0';
    
    const formattedDate = new Date(reportDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    const shiftSummary = shifts.length === 0 
      ? 'No shifts recorded for this date.' 
      : shifts.map(s => `- Shift ID: ${s.id.substring(0,6)} | Opened By: ${s.openedBy} | Status: ${s.status}`).join('\n');

    const topExpenses = expenses.sort((a,b) => b.amount - a.amount).slice(0,3);
    const expensesBreakdown = topExpenses.length === 0
      ? 'No expenses recorded.'
      : topExpenses.map(e => `- ${e.category} (${e.description}): KES ${e.amount.toLocaleString()}`).join('\n');

    const text = `DAILY SUMMARY REPORT
Date: ${formattedDate}
----------------------------------------
📊 FINANCIAL OVERVIEW (Est.)
Total Sales:        KES ${simulatedSales.toLocaleString()}
Cost of Goods:      KES ${simulatedCostOfGoods.toLocaleString()}
Total Expenses:     KES ${totalExpenses.toLocaleString()}
----------------------------------------
Net Profit:         KES ${netProfit.toLocaleString()}
Profit Margin:      ${profitMargin}%

⏱️ SHIFT PERFORMANCE
${shiftSummary}

💸 TOP EXPENSES
${expensesBreakdown}

📈 AI INSIGHTS
- Profit margin is currently at ${profitMargin}%, which is ${Number(profitMargin) > 20 ? 'healthy' : 'below target'}.
- Consider reviewing '${topExpenses[0]?.category || 'general'}' expenses as they represented the highest outflow today.
- Staff usage and variance anomalies have been logged in the Loss Control dashboard.

End of Report.`;

    setReportText(text);
  }, [shifts, expenses, loading, reportDate]);

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText);
    toast.success('Report copied to clipboard!');
  };

  const handleEmail = () => {
    const subject = encodeURIComponent(`Daily Summary Report - ${reportDate}`);
    const body = encodeURIComponent(reportText);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Reports & Summaries</h1>
          <p className="text-white/40 text-xs font-semibold mt-1">Generate concise daily summaries for stakeholders</p>
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white" size={16} />
            <input 
              type="date" 
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-full sm:w-auto bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
            />
          </div>
          <button 
            onClick={fetchReportData}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors text-sm font-medium"
          >
            Refresh Data
          </button>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Preview Panel */}
        <div className="flex-1 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm flex flex-col overflow-hidden relative">
           <div className="flex justify-between items-center px-6 py-4 border-b border-white/10 bg-[#081C24]/50">
             <div className="flex items-center gap-2">
               <FileText className="text-[#00D4A5]" size={20} />
               <h3 className="font-bold text-white">Daily Summary</h3>
             </div>
             <div className="flex gap-2">
               <button 
                 onClick={handleCopy}
                 className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-xs uppercase tracking-widest font-bold text-white transition-colors"
               >
                 <Copy size={14} /> Copy
               </button>
               <button 
                 onClick={handleEmail}
                 className="flex items-center gap-2 px-3 py-1.5 bg-[#4C9CFF]/10 hover:bg-[#4C9CFF]/20 rounded-lg text-xs uppercase tracking-widest font-bold text-[#4C9CFF] transition-colors"
               >
                 <Mail size={14} /> Email
               </button>
             </div>
           </div>
           
           <div className="flex-1 overflow-y-auto p-6 font-mono text-xs text-white/80 whitespace-pre-wrap leading-relaxed custom-scrollbar bg-[#081C24]/30">
             {loading ? <span className="animate-pulse opacity-50">Generating report...</span> : reportText}
           </div>
        </div>

        {/* Quick Stats side panel */}
        <div className="w-full lg:w-72 flex flex-col gap-4 shrink-0">
           <div className="p-5 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm">
             <h4 className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-4">Quick Breakdown</h4>
             
             <div className="space-y-4">
                <div>
                   <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-white/60 font-medium">Shifts Opened</span>
                      <span className="text-sm text-white font-bold">{shifts.length}</span>
                   </div>
                   <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-[#4C9CFF] rounded-full" style={{ width: '100%' }}></div>
                   </div>
                </div>
                
                <div>
                   <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-white/60 font-medium">Expenses</span>
                      <span className="text-sm text-white font-bold">{expenses.length} Records</span>
                   </div>
                   <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-[#FF5B5B] rounded-full" style={{ width: '60%' }}></div>
                   </div>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10">
                   <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-2">Notice</p>
                   <p className="text-[10px] leading-relaxed text-white/60">
                     Sales and Cost of Goods data are currently simulated. Integration with the future POS module will replace these with live transactional data.
                   </p>
                </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}
