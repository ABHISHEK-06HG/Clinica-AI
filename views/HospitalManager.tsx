import React, { useEffect, useState } from 'react';
import { useVitara } from '../context/VitaraContext';
import { Patient } from '../types';
import { Card } from '../components/Card';
import { Bed, UserPlus, Stethoscope, Activity, Check, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { recommendDoctor } from '../services/geminiService';
import { classifyVitals, triagePatient, generatePatientAllocationSMS, generateRoomAllocationSMS, recommendNearestBloodBank, sendSMS, getSMSLogs } from '../services/notificationService';

// Department mapping is centralized in notificationService

const DEPARTMENT_DOCTORS: Record<string, string[]> = {
    'Cardiology': ['Dr. Abhishek HG'],
    'Orthopedics': ['Dr. Aman Pandey'],
    'Neurology': ['Dr. Hrishikesh Rao'],
    'General Medicine': ['Dr. Hitesh Kumar'],
    'General': ['Dr. Hitesh Kumar']
};

export const HospitalManager: React.FC = () => {
    const { rooms, patients, doctors, assignRoom, updatePatient, showNotification } = useVitara();
    const [selectedPatientId, setSelectedPatientId] = useState('');
    const [aiRecommendation, setAiRecommendation] = useState<{ specialty: string, reasoning: string } | null>(null);
    const [isLoadingRec, setIsLoadingRec] = useState(false);
    const [smsMode, setSmsMode] = useState<'Live' | 'Demo'>('Demo');
    const [smsLogs, setSmsLogs] = useState(getSMSLogs());
    const selectedPatient = patients.find(p => p.id === selectedPatientId) || null;

    // Patients waiting for rooms (admitted but no room)
    const waitingPatients = patients.filter(p => p.admitted && !p.roomId);

    // Only not admitted patients for triage sim
    const triagePatients = patients.filter(p => !p.admitted);

    const handleTriageCheck = async (patientId: string) => {
        setSelectedPatientId(patientId);
        setAiRecommendation(null);
        const patient = patients.find(p => p.id === patientId);
        if (!patient) return;

        setIsLoadingRec(true);
        let symptoms = patient.history || "General malaise";
        const vitals = `HR: ${patient.vitals[0].heartRate}, BP: ${patient.vitals[0].bloodPressureSystolic}/${patient.vitals[0].bloodPressureDiastolic}, Temp: ${patient.vitals[0].temperature}`;

        const rec = await recommendDoctor(symptoms, vitals);
        setAiRecommendation(rec);
        setIsLoadingRec(false);
    };

    const handleAssign = async (roomId: string) => {
        if (selectedPatientId) {
            const patient = patients.find(p => p.id === selectedPatientId);
            const room = rooms.find(r => r.id === roomId);

            if (patient && room) {
                const triage = triagePatient(patient);
                const department = patient.assignedDepartment || triage.department;

                const workload = doctors.reduce<Record<string, number>>((acc, doc) => {
                    acc[doc.id] = patients.filter(p => p.assignedDoctor === doc.id).length;
                    return acc;
                }, {});

                const preferredNames = DEPARTMENT_DOCTORS[department] || DEPARTMENT_DOCTORS['General'];
                const candidateDoctors = doctors.filter(d =>
                    preferredNames.includes(d.name) ||
                    d.specialty.toLowerCase().includes(department.toLowerCase().split(' ')[0]) ||
                    department.startsWith('General')
                );

                const assignedDoctor = (candidateDoctors.length ? candidateDoctors : doctors)
                    .sort((a, b) => (workload[a.id] || 0) - (workload[b.id] || 0))[0];

                updatePatient(patient.id, { assignedDoctor: assignedDoctor.id, assignedDepartment: department });

                assignRoom(roomId, selectedPatientId);

                const patientSms = generatePatientAllocationSMS(patient, assignedDoctor, room, department);

                // Broadcast to assigned doctor + all other available doctors (as per request)
                // Sending to Assigned Doctor
                const sentAssigned = await sendSMS(doctorPhone, internalWithBlood);

                // Broadcast to others (optional, or just to all)
                // User said "send all doctor sms", so let's notify everyone available
                const otherDoctors = doctors.filter(d => d.availability === 'Available' && d.id !== assignedDoctor.id);
                for (const doc of otherDoctors) {
                    if (doc.phone) {
                        await sendSMS(doc.phone, `[VITARA] Bed Allocated. Room: ${room.number}. Assigned Doctor: ${assignedDoctor.name}. Patient: ${patient.name}.`);
                    }
                }

                await sendSMS(patient.contact, patientSms);
                setSmsLogs(getSMSLogs());

                setSelectedPatientId('');
                setAiRecommendation(null);

                if (sentDoctor) {
                    showNotification(`Room ${room.number} allocated • ${assignedDoctor.name} (${department}) notified`, 'success');
                } else {
                    showNotification(`Room allocated (SMS Failed)`, 'info');
                }
            }
        }
    };

    const scoreRoom = (roomType: string, triageStatus: string): number => {
        if (triageStatus === 'Needs Immediate Attention') return roomType === 'ICU' ? 100 : roomType === 'Private' ? 60 : 50;
        if (triageStatus === 'Under Observation') return roomType === 'Private' ? 80 : roomType === 'General' ? 70 : 60;
        return roomType === 'General' ? 80 : roomType === 'Private' ? 70 : 50;
    };

    const recommendedRooms = (() => {
        if (!selectedPatient) return [] as typeof rooms;
        const triage = triagePatient(selectedPatient);
        return rooms
            .filter(r => r.status === 'Available')
            .map(r => ({ ...r, _score: scoreRoom(r.type, triage.status) }))
            .sort((a, b) => b._score - a._score)
            .slice(0, 3);
    })();

    useEffect(() => {
        const ports = [4000, 4001, 4002, 4003, 3002, 3004, 3005, 3006, 3007, 3008, 3009, 3010];
        (async () => {
            for (const p of ports) {
                try {
                    const r = await fetch(`http://localhost:${p}/api/status`);
                    if (r.ok) {
                        const d = await r.json();
                        setSmsMode(d.twilioConfigured ? 'Live' : 'Demo');
                        break;
                    }
                } catch { }
            }
        })();
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
        >
            <header>
                <h1 className="text-3xl font-bold text-slate-800">Hospital Logistics</h1>
                <p className="text-slate-500">Bed management and AI-driven triage</p>
                <div className="mt-2">
                    <span className={`text-[11px] px-2 py-1 rounded-full ${smsMode === 'Live' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>SMS: {smsMode}</span>
                </div>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Triage & Assignment Panel */}
                <div className="xl:col-span-1 space-y-6">
                    <Card title="Patient Triage" icon={<Stethoscope className="w-5 h-5" />}>
                        <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-700">Select Incoming Patient</label>
                            <select
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                                value={selectedPatientId}
                                onChange={(e) => handleTriageCheck(e.target.value)}
                            >
                                <option value="">-- Select Patient --</option>
                                {triagePatients.map(p => (
                                    <option key={p.id} value={p.id}>{p.name} (ID: {p.id})</option>
                                ))}
                            </select>

                            {selectedPatientId && (
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                                    <div className="flex items-center gap-2 text-slate-700 font-semibold">
                                        <Activity className="w-4 h-4 text-teal-600" /> AI Analysis
                                    </div>
                                    {isLoadingRec ? (
                                        <p className="text-sm text-slate-500 animate-pulse">Consulting AI Specialists...</p>
                                    ) : aiRecommendation ? (
                                        <>
                                            <div className="text-sm">
                                                <span className="text-slate-500">Suggested Specialist:</span>
                                                <p className="text-indigo-600 font-bold">{aiRecommendation.specialty}</p>
                                            </div>
                                            <div className="text-xs text-slate-500 bg-white p-2 rounded border border-slate-100">
                                                "{aiRecommendation.reasoning}"
                                            </div>
                                            {selectedPatient && (
                                                <div className="mt-3">
                                                    <span className="text-slate-500 text-sm">Smart Bed Recommendation:</span>
                                                    <div className="mt-2 grid grid-cols-1 gap-2">
                                                        {recommendedRooms.map(r => (
                                                            <button
                                                                key={r.id}
                                                                onClick={() => handleAssign(r.id)}
                                                                className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50 transition"
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <span className="font-medium text-slate-800">Room {r.number}</span>
                                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">{r.type}</span>
                                                                </div>
                                                                <div className="text-xs text-slate-500">Optimized for current care priority</div>
                                                            </button>
                                                        ))}
                                                        {recommendedRooms.length > 0 && (
                                                            <button
                                                                onClick={() => handleAssign(recommendedRooms[0].id)}
                                                                className="mt-2 w-full px-3 py-2 rounded-lg bg-teal-600 text-white hover:bg-teal-700"
                                                            >Assign Best Bed</button>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                            <div className="mt-2">
                                                <span className="text-slate-500 text-sm">Best Match:</span>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                                    <span className="text-sm font-medium text-slate-700">
                                                        {doctors.find(d => d.specialty.includes(aiRecommendation.specialty.split(' ')[0]))?.name || "Dr. On Call"}
                                                    </span>
                                                </div>
                                            </div>
                                        </>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    </Card>

                    <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-indigo-200">
                        <h3 className="font-bold text-lg mb-2">Intelligent Routing</h3>
                        <p className="text-indigo-100 text-sm mb-4">
                            Select a room from the map to automatically admit the selected patient and notify the recommended department.
                        </p>
                    </div>
                    <Card title="SMS Outbox" icon={<Activity className="w-5 h-5" />}>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-slate-500">Recent messages</span>
                                <button onClick={() => setSmsLogs(getSMSLogs())} className="px-2 py-1 text-xs rounded bg-slate-100 hover:bg-slate-200">Refresh</button>
                            </div>
                            <div className="divide-y divide-slate-100">
                                {smsLogs.slice(0, 5).map((l, idx) => (
                                    <div key={idx} className="py-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="font-medium text-slate-800">To: {l.to}</span>
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full ${l.success ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{l.success ? 'Sent' : 'Fallback'}</span>
                                        </div>
                                        <div className="text-slate-600 truncate">{l.body}</div>
                                    </div>
                                ))}
                                {smsLogs.length === 0 && (<div className="py-2 text-xs text-slate-500">No messages yet</div>)}
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Room Map */}
                <div className="xl:col-span-2">
                    <Card title="Unit A - Bed Availability" icon={<Bed className="w-5 h-5" />}>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {rooms.map(room => {
                                const statusColors = {
                                    'Available': 'bg-green-50 border-green-200 hover:border-green-400',
                                    'Occupied': 'bg-red-50 border-red-200',
                                    'Maintenance': 'bg-slate-100 border-slate-200 text-slate-400'
                                };
                                const canAssign = room.status === 'Available' && selectedPatientId;

                                return (
                                    <motion.div
                                        key={room.id}
                                        whileHover={{ scale: 1.02 }}
                                        onClick={() => canAssign && handleAssign(room.id)}
                                        className={`
                                    relative p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-32
                                    ${statusColors[room.status]}
                                    ${canAssign ? 'ring-2 ring-offset-2 ring-teal-500 cursor-pointer' : ''}
                                    ${room.status === 'Occupied' ? 'opacity-90' : ''}
                                `}
                                    >
                                        <div className="flex justify-between items-start">
                                            <span className="font-bold text-slate-700">Rm {room.number}</span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/50">
                                                {room.type}
                                            </span>
                                        </div>

                                        {room.status === 'Occupied' ? (
                                            <div className="mt-2">
                                                <div className="flex items-center gap-1 text-xs text-red-600 font-medium mb-1">
                                                    <UserPlus className="w-3 h-3" /> Occupied
                                                </div>
                                                <p className="text-xs text-slate-600 truncate">
                                                    {patients.find(p => p.id === room.currentPatientId)?.name || 'Unknown'}
                                                </p>
                                            </div>
                                        ) : room.status === 'Available' ? (
                                            <div className="mt-auto flex items-center gap-1 text-green-600 text-sm font-medium">
                                                <Check className="w-4 h-4" /> Free
                                            </div>
                                        ) : (
                                            <div className="mt-auto text-xs text-slate-400 font-medium">Offline</div>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </Card>
                </div>
            </div>
        </motion.div>
    );
};