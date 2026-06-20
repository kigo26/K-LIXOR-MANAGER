import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { AlertOctagon, TrendingDown, Users, Wine, Search, AlertTriangle, FileWarning, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const mockChartData = [
  { name: 'Mon', breakages: 2, staffUsage: 5, missingStock: 0 },
  { name: 'Tue', breakages: 0, staffUsage: 4, missingStock: 1 },
  { name: 'Wed', breakages: 1, staffUsage: 6, missingStock: 0 },
  { name: 'Thu', breakages: 3, staffUsage: 5, missingStock: 2 },
  { name: 'Fri', breakages: 1, staffUsage: 8, missingStock: 0 },
  { name: 'Sat', breakages: 5, staffUsage: 12, missingStock: 4 },
  { name: 'Sun', breakages: 2, staffUsage: 9, missingStock: 1 },
];

const alertFeed = [
  { id: 1, type: 'missing', item: 'Smirnoff Vodka 750ml', variance: -3, cost: 4500, time: '2 hours ago', status: 'investigating' },
  { id: 2, type: 'breakage', item: 'Heineken 500ml', variance: -2, cost: 700, time: '5 hours ago', status: 'logged' },
  { id: 3, type: 'staff', item: 'Jameson Irish Whiskey', variance: -1, cost: 3200, time: '1 day ago', status: 'approved' },
  { id: 4, type: 'missing', item: 'Tusker Lager 500ml', variance: -5, cost: 1250, time: '1 day ago', status: 'investigating' },
  { id: 5, type: 'breakage', item: 'Jack Daniels 1L', variance: -1, cost: 5500, time: '2 days ago', status: 'logged' },
];

export function LossControl() {
  const [activeTab, setActiveTab] = useState<'trends' | 'alerts'>('trends');

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Loss Monitoring</h1>
          <p className="text-white/40 text-xs font-semibold mt-1">Monitor breakages, staff usage, and missing inventory</p>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
        {[
          { title: "Total Loss Value (Week)", value: "KES 15,150", icon: TrendingDown, trend: "+5.2%", isPositive: false, highlight: true },
          { title: "Total Breakages", value: "14 Items", icon: Wine, trend: "-10%", isPositive: true },
          { title: "Staff Usage", value: "49 Items", icon: Users, trend: "Stable", isPositive: true },
          { title: "Missing Stock", value: "8 Items", icon: AlertOctagon, trend: "+12%", isPositive: false, highlight: true },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={stat.title} 
              className={`p-5 rounded-3xl border ${stat.highlight ? 'border-[#FF5B5B]/30 bg-[#FF5B5B]/10' : 'border-white/10 bg-white/5'} backdrop-blur-sm relative overflow-hidden`}
            >
              <div className="flex justify-between items-start mb-4">
                 <div className={`p-2 rounded-xl ${stat.highlight ? 'bg-[#FF5B5B]/20 text-[#FF5B5B]' : 'bg-[#00D4A5]/10 text-[#00D4A5]'}`}>
                    <Icon size={20} />
                 </div>
                 {stat.trend && (
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 uppercase tracking-wider ${stat.isPositive ? 'text-[#00D4A5] bg-[#00D4A5]/10' : 'text-[#FF5B5B] bg-[#FF5B5B]/10'}`}>
                      {stat.isPositive ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                      {stat.trend}
                    </span>
                 )}
              </div>
              <h3 className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-1">{stat.title}</h3>
              <p className={`text-2xl font-bold mt-1 tabular-nums tracking-tight ${stat.highlight ? 'text-[#FF5B5B]' : 'text-white'}`}>{stat.value}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Main Chart */}
        <div className="flex-1 rounded-3xl border border-white/10 bg-white/5 flex flex-col p-6 min-h-[300px]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-white">Loss Patterns (Current Week)</h2>
            <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest">
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#FF5B5B]"></div> Breakages</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#4C9CFF]"></div> Missing</span>
              <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#FFB84C]"></div> Staff Usage</span>
            </div>
          </div>
          <div className="flex-1 min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="rgba(255,255,255,0.4)" 
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="rgba(255,255,255,0.4)" 
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ 
                    backgroundColor: '#081C24', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
                <Bar dataKey="breakages" name="Breakages" stackId="a" fill="#FF5B5B" radius={[0, 0, 4, 4]} />
                <Bar dataKey="missingStock" name="Missing Stock" stackId="a" fill="#4C9CFF" />
                <Bar dataKey="staffUsage" name="Staff Usage" stackId="a" fill="#FFB84C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* High Variance Alert Feed */}
        <div className="w-full lg:w-96 rounded-3xl border border-white/10 bg-white/5 flex flex-col p-6 shrink-0 h-[400px] lg:h-auto overflow-hidden">
          <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileWarning size={20} className="text-[#FFB84C]" />
                Variance Alerts
              </h2>
              <p className="text-[10px] uppercase font-bold tracking-widest text-white/40 mt-1">Needs Attention</p>
            </div>
            <div className="bg-[#FFB84C]/20 text-[#FFB84C] px-2 py-0.5 rounded-full text-[10px] font-bold">5 New</div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
            {alertFeed.map((alert, i) => (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                key={alert.id}
                className="bg-white/5 border border-white/5 rounded-2xl p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-md ${
                    alert.type === 'missing' ? 'bg-[#4C9CFF]/10 text-[#4C9CFF]' :
                    alert.type === 'breakage' ? 'bg-[#FF5B5B]/10 text-[#FF5B5B]' :
                    'bg-[#FFB84C]/10 text-[#FFB84C]'
                  }`}>
                    {alert.type}
                  </span>
                  <span className="text-[10px] text-white/40 font-mono">{alert.time}</span>
                </div>
                <h4 className="text-sm font-bold text-white mb-2">{alert.item}</h4>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-0.5">Variance</p>
                    <p className="text-xl font-bold text-[#FF5B5B] tabular-nums tracking-tight">{alert.variance}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-0.5">Est. Value</p>
                    <p className="text-xs font-mono text-white/60">KES {alert.cost}</p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-white/5 flex gap-2">
                  <button className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest font-bold text-white transition-colors">
                    Review
                  </button>
                  <button className="flex-1 py-1.5 bg-[#00D4A5]/10 hover:bg-[#00D4A5]/20 rounded-lg text-[10px] uppercase tracking-widest font-bold text-[#00D4A5] transition-colors">
                    Resolve
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
