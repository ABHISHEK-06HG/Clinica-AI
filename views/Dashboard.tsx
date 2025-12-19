import React from 'react';
import { useVitara } from '../context/VitaraContext';
import { Card } from '../components/Card';
import { Users, Bed, Activity, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { motion } from 'framer-motion';

export const Dashboard: React.FC = () => {
  const { patients, rooms, doctors } = useVitara();

  const DoctorCountDisplay = () => {
    const available = doctors.filter(d => d.availability === 'Available');
    return (
      <div className="group relative">
        <span>{available.length}</span>
        <div className="absolute left-0 top-full mt-2 w-48 bg-white border border-slate-200 shadow-xl rounded-lg p-2 hidden group-hover:block z-50">
          <p className="text-xs font-bold text-slate-500 mb-2 uppercase">On Call:</p>
          <ul className="text-xs space-y-1">
            {available.map(d => (
              <li key={d.id} className="text-slate-700 font-medium">• {d.name}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  const occupiedBeds = rooms.filter(r => r.status === 'Occupied').length;
  const totalBeds = rooms.length;
  const criticalPatients = patients.filter(p => {
    const latestVitals = p.vitals[0];
    return latestVitals && (latestVitals.heartRate > 100 || latestVitals.oxygenLevel < 95);
  }).length;

  const chartData = [
    { name: 'Mon', admissions: 4, discharges: 2 },
    { name: 'Tue', admissions: 3, discharges: 4 },
    { name: 'Wed', admissions: 7, discharges: 3 },
    { name: 'Thu', admissions: 5, discharges: 5 },
    { name: 'Fri', admissions: 9, discharges: 6 },
    { name: 'Sat', admissions: 4, discharges: 2 },
    { name: 'Sun', admissions: 3, discharges: 1 },
  ];

  const occupancyRate = Math.round((occupiedBeds / totalBeds) * 100);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Hospital Overview</h1>
        <p className="text-slate-500">Real-time monitoring and analytics</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-teal-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-sm font-medium">Total Patients</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">{patients.length}</h3>
            </div>
            <div className="bg-teal-100 p-2 rounded-lg">
              <Users className="w-6 h-6 text-teal-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-green-600">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span>+12% from last week</span>
          </div>
        </Card>

        <Card className="border-l-4 border-blue-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-sm font-medium">Bed Occupancy</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">{occupancyRate}%</h3>
            </div>
            <div className="bg-blue-100 p-2 rounded-lg">
              <Bed className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 w-full bg-slate-100 rounded-full h-2">
            <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${occupancyRate}%` }}></div>
          </div>
        </Card>

        <Card className="border-l-4 border-red-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-sm font-medium">Critical Cases</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">{criticalPatients}</h3>
            </div>
            <div className="bg-red-100 p-2 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <div className="mt-4 text-sm text-red-600">
            Requires immediate attention
          </div>
        </Card>

        <Card className="border-l-4 border-indigo-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-sm font-medium">Available Doctors</p>
              <h3 className="text-3xl font-bold text-slate-800 mt-1">
                {/* useVitara() doesn't expose doctors directly in this file context yet, let's check imports */}
                {/* Actually Dashboard.tsx:9 has `const { patients, rooms } = useVitara();` */}
                {/* We need to extract doctors as well */}
                <DoctorCountDisplay />
              </h3>
            </div>
            <div className="bg-indigo-100 p-2 rounded-lg">
              <Activity className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-indigo-600">
            <CheckCircle className="w-4 h-4 mr-1" />
            <span>All departments active</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Admissions vs Discharges" className="lg:col-span-2">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorAds" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="admissions" stroke="#0d9488" fillOpacity={1} fill="url(#colorAds)" />
                <Area type="monotone" dataKey="discharges" stroke="#64748b" fillOpacity={1} fill="url(#colorDis)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Live Vitals Stream">
          <div className="space-y-4">
            {patients.slice(0, 4).map(patient => (
              <div key={patient.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${patient.admitted ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  <div>
                    <p className="font-semibold text-slate-700 text-sm">{patient.name}</p>
                    <p className="text-xs text-slate-400">{patient.id}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono font-medium text-teal-600">{patient.vitals[0]?.heartRate} BPM</p>
                  <p className="text-xs text-slate-400">Heart Rate</p>
                </div>
              </div>
            ))}
            <button className="w-full py-2 text-sm text-teal-600 font-medium hover:text-teal-700">View All Monitoring</button>
          </div>
        </Card>
      </div>
    </motion.div>
  );
};