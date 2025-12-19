import React, { useState } from 'react';
import { BloodGroup } from '../types';
import { getAllBloodBanks, searchBloodBanks } from '../services/bloodBankService';
import { getCompatibleDonors } from '../services/bloodCompatibilityService';
import { Droplet, MapPin, Phone, Mail, Clock, AlertCircle, Search, Navigation, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { BloodBankSearchResult } from '../types';

export const BloodBankEmergency: React.FC = () => {
    const [selectedBloodGroup, setSelectedBloodGroup] = useState<BloodGroup | ''>('');
    const [location, setLocation] = useState('');
    const [searchResults, setSearchResults] = useState<BloodBankSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [inventory, setInventory] = useState<Record<BloodGroup, number>>({} as any);
    const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);

    const bloodGroups = Object.values(BloodGroup);

    React.useEffect(() => {
        const banks = getAllBloodBanks();
        const aggregate: Record<BloodGroup, number> = {} as any;
        bloodGroups.forEach(g => aggregate[g as BloodGroup] = 0);
        banks.forEach(bank => {
            bloodGroups.forEach(g => {
                aggregate[g as BloodGroup] += bank.availableBloodGroups[g as BloodGroup] || 0;
            });
        });
        setInventory(aggregate);

        const criticalGroup = bloodGroups.find(g => aggregate[g as BloodGroup] < 15);
        if (criticalGroup) {
            setEmergencyAlert(`Urgent Requirement: ${criticalGroup} blood needed. If available, please contact Vitara Medical AI Blood Bank immediately.`);
        }
    }, []);

    const handleSearch = () => {
        if (!selectedBloodGroup || !location.trim()) {
            return;
        }

        setIsSearching(true);
        setHasSearched(false);

        // Simulate API delay for better UX
        setTimeout(() => {
            const results = searchBloodBanks(selectedBloodGroup as BloodGroup, location);
            setSearchResults(results);
            setIsSearching(false);
            setHasSearched(true);
        }, 800);
    };

    const compatibleGroups = selectedBloodGroup ? getCompatibleDonors(selectedBloodGroup as BloodGroup) : [];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-br from-red-500 via-rose-500 to-pink-500 rounded-2xl p-8 text-white shadow-xl">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                        <Droplet className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold">Blood Bank Emergency</h1>
                        <p className="text-red-100 mt-1">Find compatible blood donors near you</p>
                    </div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-red-50">
                            In case of emergency, contact the blood bank directly using the emergency number provided.
                            Always verify blood availability before visiting.
                        </p>
                    </div>
                </div>
            </div>

            {/* Inventory Dashboard */}
            <div className="grid lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-sm text-slate-500">Live Blood Inventory</p>
                            <h2 className="text-2xl font-bold text-slate-800">Stocks by Blood Group</h2>
                        </div>
                        <Activity className="w-6 h-6 text-red-500" />
                    </div>
                    <div className="grid md:grid-cols-4 gap-4">
                        {bloodGroups.map(group => {
                            const units = inventory[group as BloodGroup] || 0;
                            const pct = Math.min(100, (units / 60) * 100);
                            const level = units >= 40 ? 'Sufficient' : units >= 20 ? 'Low' : 'Critical';
                            const colors = level === 'Sufficient' ? 'from-emerald-500 to-teal-500' : level === 'Low' ? 'from-amber-500 to-orange-500' : 'from-rose-500 to-red-600';
                            return (
                                <div key={group} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-semibold text-slate-800">{group}</span>
                                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${level === 'Sufficient' ? 'bg-emerald-100 text-emerald-700' : level === 'Low' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                                            {level}
                                        </span>
                                    </div>
                                    <div className="text-3xl font-bold text-slate-900">{units}</div>
                                    <div className="text-xs text-slate-500 mb-2">Units available</div>
                                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div className={`h-full bg-gradient-to-r ${colors}`} style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <div className="bg-gradient-to-br from-sky-500 to-teal-500 text-white rounded-2xl p-6 shadow-lg">
                    <h3 className="text-xl font-bold mb-2">Predictive Intelligence</h3>
                    <p className="text-sky-50 text-sm mb-4">Monitoring patient inflow, surgeries, and emergencies to predict shortages and trigger donor outreach automatically.</p>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                <AlertCircle className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold">Emergency Load Watch</p>
                                <p className="text-xs text-sky-100">Auto-prioritizes O- and AB+ when trauma cases spike.</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                <Droplet className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold">Donor Outreach</p>
                                <p className="text-xs text-sky-100">Suggests outreach when stock falls below safe thresholds.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {emergencyAlert && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5" />
                    <span className="text-sm font-semibold">{emergencyAlert}</span>
                </div>
            )}

            {/* Search Form */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-slate-200">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Search for Blood Banks</h2>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                    {/* Blood Group Selection */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Required Blood Group *
                        </label>
                        <div className="relative">
                            <Droplet className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-500" />
                            <select
                                value={selectedBloodGroup}
                                onChange={(e) => setSelectedBloodGroup(e.target.value as BloodGroup)}
                                className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white text-slate-800 font-medium"
                            >
                                <option value="">Select Blood Group</option>
                                {bloodGroups.map((group) => (
                                    <option key={group} value={group}>
                                        {group}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Location Input */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Your Location *
                        </label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="Enter city or area (e.g., Andheri, Mumbai)"
                                className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                            />
                        </div>
                    </div>
                </div>

                {/* Search Button */}
                <button
                    onClick={handleSearch}
                    disabled={!selectedBloodGroup || !location.trim() || isSearching}
                    className="w-full bg-gradient-to-r from-red-500 to-rose-500 text-white py-3 px-6 rounded-xl font-semibold hover:from-red-600 hover:to-rose-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-red-500/30"
                >
                    {isSearching ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Searching...
                        </>
                    ) : (
                        <>
                            <Search className="w-5 h-5" />
                            Search Blood Banks
                        </>
                    )}
                </button>
            </div>

            {/* Compatible Blood Groups Info */}
            {selectedBloodGroup && compatibleGroups.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-blue-50 border border-blue-200 rounded-2xl p-6"
                >
                    <h3 className="text-lg font-bold text-blue-900 mb-3">Compatible Donor Groups</h3>
                    <div className="flex flex-wrap gap-2">
                        {compatibleGroups.map((group) => (
                            <span
                                key={group}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold text-sm shadow-md"
                            >
                                {group}
                            </span>
                        ))}
                    </div>
                    <p className="text-sm text-blue-700 mt-3">
                        {selectedBloodGroup === BloodGroup.AB_POS && "Universal Recipient - Can receive from all blood groups"}
                        {selectedBloodGroup === BloodGroup.O_NEG && "Can only receive O- blood"}
                        {selectedBloodGroup !== BloodGroup.AB_POS && selectedBloodGroup !== BloodGroup.O_NEG &&
                            `Can receive blood from: ${compatibleGroups.join(', ')}`}
                    </p>
                </motion.div>
            )}

            {/* Search Results */}
            <AnimatePresence mode="wait">
                {isSearching && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center py-12"
                    >
                        <div className="text-center">
                            <div className="w-16 h-16 border-4 border-red-200 border-t-red-500 rounded-full animate-spin mx-auto mb-4" />
                            <p className="text-slate-600 font-medium">Searching for blood banks...</p>
                        </div>
                    </motion.div>
                )}

                {!isSearching && hasSearched && searchResults.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center"
                    >
                        <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                        <h3 className="text-lg font-bold text-yellow-900 mb-2">No Blood Banks Found</h3>
                        <p className="text-yellow-700">
                            No blood banks with compatible blood groups found in your area.
                            Try searching in a nearby location or contact emergency services.
                        </p>
                    </motion.div>
                )}

                {!isSearching && searchResults.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-slate-800">
                                Nearest Blood Banks ({searchResults.length})
                            </h2>
                            <span className="text-sm text-slate-500">Sorted by distance</span>
                        </div>

                        <div className="grid gap-4">
                            {searchResults.map((bank, index) => (
                                <motion.div
                                    key={bank.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden hover:shadow-xl transition-shadow duration-300"
                                >
                                    <div className="p-6">
                                        {/* Header */}
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="text-xl font-bold text-slate-800">{bank.name}</h3>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${bank.status === 'Open 24/7'
                                                            ? 'bg-green-100 text-green-700'
                                                            : bank.status === 'Open'
                                                                ? 'bg-blue-100 text-blue-700'
                                                                : 'bg-red-100 text-red-700'
                                                        }`}>
                                                        {bank.status}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-600">
                                                    <Navigation className="w-4 h-4 text-red-500" />
                                                    <span className="font-semibold text-red-600">{bank.distance} km away</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Available Blood Groups */}
                                        <div className="mb-4">
                                            <h4 className="text-sm font-semibold text-slate-700 mb-2">Available Compatible Blood:</h4>
                                            <div className="flex flex-wrap gap-2">
                                                {compatibleGroups.map((group) => {
                                                    const units = bank.availableBloodGroups[group];
                                                    if (!units || units === 0) return null;

                                                    return (
                                                        <div
                                                            key={group}
                                                            className="px-3 py-2 bg-gradient-to-br from-red-500 to-rose-500 text-white rounded-lg font-semibold text-sm shadow-md flex items-center gap-2"
                                                        >
                                                            <Droplet className="w-4 h-4" />
                                                            <span>{group}: {units} units</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Contact Information */}
                                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                                            <div className="flex items-start gap-3">
                                                <MapPin className="w-5 h-5 text-slate-400 mt-0.5 flex-shrink-0" />
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700">Address</p>
                                                    <p className="text-sm text-slate-600">{bank.address}</p>
                                                    <p className="text-xs text-slate-500">{bank.city}, {bank.state}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-3">
                                                <Clock className="w-5 h-5 text-slate-400 mt-0.5 flex-shrink-0" />
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700">Operating Hours</p>
                                                    <p className="text-sm text-slate-600">{bank.operatingHours}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Contact Buttons */}
                                        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-200">
                                            <a
                                                href={`tel:${bank.phone}`}
                                                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
                                            >
                                                <Phone className="w-4 h-4" />
                                                {bank.phone}
                                            </a>
                                            <a
                                                href={`tel:${bank.emergencyContact}`}
                                                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                                            >
                                                <AlertCircle className="w-4 h-4" />
                                                Emergency: {bank.emergencyContact}
                                            </a>
                                            <a
                                                href={`mailto:${bank.email}`}
                                                className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
                                            >
                                                <Mail className="w-4 h-4" />
                                                Email
                                            </a>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
