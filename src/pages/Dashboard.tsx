import { useEffect, useState } from 'react';
import { checkStockLevels } from '../lib/inventoryUtils';
import { Product } from '../types';
import { TrendingUp, TrendingDown, DollarSign, PackageOpen, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const mockChartData = [
  { name: 'Mon', revenue: 4000, profit: 2400 },
  { name: 'Tue', revenue: 3000, profit: 1398 },
  { name: 'Wed', revenue: 2000, profit: 9800 },
  { name: 'Thu', revenue: 2780, profit: 3908 },
  { name: 'Fri', revenue: 1890, profit: 4800 },
  { name: 'Sat', revenue: 2390, profit: 3800 },
  { name: 'Sun', revenue: 3490, profit: 4300 },
];

export function Dashboard() {
  const [stats, setStats] = useState({
    products: 0,
    lowStock: 0,
    stockValue: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<Product[]>([]);
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const result = await checkStockLevels();
        setStats({
          products: result.totalProducts,
          lowStock: result.lowStockCount,
          stockValue: result.stockValue
        });
        setLowStockItems(result.lowStockItems);
      } catch (err) {
        console.error("Error fetching stats", err);
      }
    };
    
    fetchStats();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-white tracking-tight">Overview</h1>
        <p className="text-white/40 text-xs font-semibold mt-1">Today's business performance</p>
      </header>

      {lowStockItems.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#FF5B5B]/10 border border-[#FF5B5B]/30 rounded-2xl p-4 flex items-start gap-4"
        >
          <div className="p-2 bg-[#FF5B5B]/20 rounded-xl text-[#FF5B5B] shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-[#FF5B5B] font-bold text-sm">Low Stock Alert</h3>
            <p className="text-white/60 text-xs mt-1">
              {lowStockItems.length} {lowStockItems.length === 1 ? 'item needs' : 'items need'} reordering: {lowStockItems.slice(0, 3).map(p => p.name).join(', ')}
              {lowStockItems.length > 3 && ` and ${lowStockItems.length - 3} more`}.
            </p>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: "Today's Revenue", value: "KES 42,500", icon: DollarSign, trend: "+12.5%", isPositive: true },
          { title: "Net Profit", value: "KES 18,200", icon: TrendingUp, trend: "+8.2%", isPositive: true },
          { title: "Inventory Value", value: `KES ${stats.stockValue.toLocaleString()}`, icon: PackageOpen, trend: "Current", isPositive: true },
          { title: "Low Stock Alerts", value: stats.lowStock.toString(), icon: AlertTriangle, trend: "Requires action", isPositive: false, highlight: true }
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={stat.title} 
              className={`p-5 rounded-2xl border ${stat.highlight ? 'border-[#FF5B5B]/30 bg-[#FF5B5B]/10' : 'border-white/10 bg-white/5'} backdrop-blur-sm relative overflow-hidden`}
            >
              <div className="flex justify-between items-start mb-4">
                 <div className={`p-2 rounded-xl ${stat.highlight ? 'bg-[#FF5B5B]/20 text-[#FF5B5B]' : 'bg-[#00D4A5]/10 text-[#00D4A5]'}`}>
                    <Icon size={20} />
                 </div>
                 {stat.trend && (
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${stat.isPositive ? 'text-[#00D4A5] bg-[#00D4A5]/10' : 'text-[#FF5B5B] bg-[#FF5B5B]/10'}`}>
                      {stat.trend}
                    </span>
                 )}
              </div>
              <h3 className="text-white/40 text-xs font-semibold mb-1">{stat.title}</h3>
              <p className={`text-2xl font-bold mt-1 tabular-nums tracking-tight ${stat.highlight ? 'text-[#FF5B5B]' : 'text-white'}`}>{stat.value}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
         <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 p-6 rounded-3xl border border-white/10 bg-white/5 h-full flex flex-col"
          >
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-lg font-bold text-white">Revenue Trend</h2>
            </div>
            <div className="flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockChartData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00D4A5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00D4A5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#4b5563" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#4b5563" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `K${value/1000}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0D2631', borderColor: '#1a3a46', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#00D4A5" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
         </motion.div>

         <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="p-6 rounded-3xl border border-white/10 bg-white/5 flex flex-col h-full"
         >
            <h2 className="text-lg font-bold text-white mb-6">Recent Activity</h2>
            <div className="space-y-4">
              {[
                { time: '10:42 AM', action: 'Shift Closed (Morning)', user: 'Mike K.' },
                { time: '09:15 AM', action: 'Delivery Received (EABL)', user: 'Sarah M.', highlight: true },
                { time: 'Yesterday', action: 'Expense Recorded (Rent)', user: 'Owner' },
                { time: 'Yesterday', action: 'Shift Closed (Evening)', user: 'Sarah M.' },
              ].map((activity, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-2 h-2 rounded-full ${activity.highlight ? 'bg-[#00D4A5]' : 'bg-white/20'} mt-1.5`}></div>
                    {i !== 3 && <div className="w-0.5 h-10 bg-white/10 mt-1"></div>}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{activity.action}</p>
                    <p className="text-white/60 text-[10px] mt-0.5">{activity.user} • {activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
         </motion.div>
      </div>
    </div>
  );
}
