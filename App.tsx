import React, { useState } from 'react';
import { VitaraProvider, useVitara } from './context/VitaraContext';
import { Login } from './views/Login';
import { Dashboard } from './views/Dashboard';
import { Patients } from './views/Patients';
import { HospitalManager } from './views/HospitalManager';
import { BloodBankEmergency } from './views/BloodBankEmergency';
import { MedicalAssistant } from './views/MedicalAssistant';
import { LayoutDashboard, Users, Activity, Building2, Droplet, LogOut, Menu, X, MessageSquareText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ToastContainer } from './components/Toast';

// Sidebar Navigation Component
const Sidebar = ({ currentView, setView, isMobile, closeMobile }: { currentView: string, setView: (v: string) => void, isMobile: boolean, closeMobile: () => void }) => {
    const { logout, user } = useVitara();

    const navItems = [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        { id: 'patients', label: 'Patients', icon: Users },
        { id: 'bloodbank', label: 'Blood Bank', icon: Droplet },
        { id: 'hospital', label: 'Hospital', icon: Building2 },
        { id: 'assistant', label: 'AI Assistant', icon: MessageSquareText },
    ];

    return (
        <div className="h-full flex flex-col bg-slate-900 text-white w-64">
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
                        <Activity className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="font-bold text-xl tracking-tight">Vitara</h1>
                        <p className="text-xs text-slate-400 font-medium tracking-wide">MEDICAL OS</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2">
                {navItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => { setView(item.id); if (isMobile) closeMobile(); }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden
                    ${currentView === item.id ? 'bg-teal-600 text-white shadow-lg shadow-teal-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
                `}
                    >
                        <item.icon className={`w-5 h-5 ${currentView === item.id ? 'animate-pulse' : ''}`} />
                        <span className="font-medium">{item.label}</span>
                        {currentView === item.id && (
                            <motion.div layoutId="active-nav" className="absolute left-0 w-1 h-8 bg-white rounded-r-full" />
                        )}
                    </button>
                ))}
            </nav>

            <div className="p-4 border-t border-slate-800">
                <div className="bg-slate-800 rounded-xl p-4 mb-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-xs font-bold">
                        {user?.name.charAt(0)}
                    </div>
                    <div className="overflow-hidden">
                        <p className="text-sm font-medium truncate">{user?.name}</p>
                        <p className="text-xs text-slate-400 truncate">{user?.role}</p>
                    </div>
                </div>
                <button
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg transition-colors"
                >
                    <LogOut className="w-4 h-4" /> Sign Out
                </button>
            </div>
        </div>
    );
};

const MainLayout = () => {
    const { user } = useVitara();
    const [view, setView] = useState('dashboard');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    if (!user) return <Login />;

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            {/* Desktop Sidebar */}
            <div className="hidden md:block shadow-xl z-20">
                <Sidebar currentView={view} setView={setView} isMobile={false} closeMobile={() => { }} />
            </div>

            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setMobileMenuOpen(false)}
                            className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 z-50 md:hidden"
                        >
                            <Sidebar currentView={view} setView={setView} isMobile={true} closeMobile={() => setMobileMenuOpen(false)} />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Main Content */}
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                {/* Mobile Header */}
                <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center">
                            <Activity className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-slate-800">Vitara</span>
                    </div>
                    <button onClick={() => setMobileMenuOpen(true)} className="p-2 text-slate-600">
                        <Menu className="w-6 h-6" />
                    </button>
                </div>

                <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
                    <div className="max-w-7xl mx-auto">
                        {view === 'dashboard' && <Dashboard />}
                        {view === 'patients' && <Patients />}
                        {view === 'bloodbank' && <BloodBankEmergency />}
                        {view === 'hospital' && <HospitalManager />}
                        {view === 'assistant' && <MedicalAssistant />}
                    </div>
                </main>

                {/* Notification Toasts */}
                <ToastContainer />
            </div>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <VitaraProvider>
            <MainLayout />
        </VitaraProvider>
    );
};

export default App;