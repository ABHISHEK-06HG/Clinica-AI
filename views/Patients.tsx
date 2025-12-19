import React, { useState } from 'react';
import { useVitara } from '../context/VitaraContext';
import { Card } from '../components/Card';
import { Plus, Search, Filter, User, Phone, MapPin, HeartPulse, Save, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Patient, BloodGroup } from '../types';
import { classifyVitals, triagePatient, generatePatientAdmissionSMS, generatePatientWelcomeSMS, sendSMS } from '../services/notificationService';
import { parsePatientDetails } from '../services/geminiService';
import { Sparkles, FileText, Loader } from 'lucide-react';

export const Patients: React.FC = () => {
  const { patients, addPatient, showNotification, doctors } = useVitara();
  const [isAdding, setIsAdding] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [formKey, setFormKey] = useState(0);
  const [prefill, setPrefill] = useState<any>({});
  const [temp, setTemp] = useState<number>(36.5);
  const [spo2, setSpo2] = useState<number>(98);

  const filteredPatients = patients.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const newPatient: Patient = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      name: formData.get('name') as string,
      age: Number(formData.get('age')),
      gender: formData.get('gender') as any,
      address: formData.get('address') as string,
      contact: (formData.get('contact') as string).replace(/^(\d{10})$/, '+91$1'),
      bloodGroup: formData.get('bloodGroup') as BloodGroup,
      vitals: [{
        temperature: Number(formData.get('temp')),
        bloodPressureSystolic: Number(formData.get('bp_sys')),
        bloodPressureDiastolic: Number(formData.get('bp_dia')),
        heartRate: Number(formData.get('hr')),
        oxygenLevel: Number(formData.get('spo2')),
        sugarLevel: Number(formData.get('sugar')),
        timestamp: new Date().toISOString()
      }],
      admitted: false,
      history: formData.get('history') as string
    };

    const vitalsStatus = classifyVitals(newPatient.vitals[0]);
    const triage = triagePatient(newPatient);
    newPatient.assignedDepartment = triage.department;

    console.log("Registering Patient:", newPatient.name); // Debug log

    addPatient(newPatient);
    setIsAdding(false);

    // TRIGGER SMS TO DOCTOR TEAM (internal triage)
    // Map status to User's requested terms: Stable, Critical, Warning
    let conditionLabel = 'STABLE';
    if (vitalsStatus.status === 'Needs Immediate Attention') conditionLabel = 'CRITICAL';
    else if (vitalsStatus.status === 'Under Observation') conditionLabel = 'WARNING';

    const smsBody = `[VITARA ALERT] New Patient: ${newPatient.name}. Status: ${conditionLabel}. Vitals: BP ${newPatient.vitals[0].bloodPressureSystolic}/${newPatient.vitals[0].bloodPressureDiastolic}, Temp ${newPatient.vitals[0].temperature}, SpO2 ${newPatient.vitals[0].oxygenLevel}. Summary: ${vitalsStatus.summary}`;

    // Broadcast to all doctors (using verified list from context)
    let successCount = 0;
    // Sending to all 4 doctors as requested
    const allDoctors = doctors;

    for (const doc of allDoctors) {
      if (doc.phone) {
        const sent = await sendSMS(doc.phone, smsBody);
        if (sent) successCount++;
      }
    }

    // Send calm, patient-friendly acknowledgement SMS
    const patientSms = generatePatientWelcomeSMS(newPatient, vitalsStatus.status);
    await sendSMS(newPatient.contact, patientSms);

    if (successCount > 0) {
      showNotification(`Alert sent to ${successCount} doctors: Status ${conditionLabel}`, 'success');
    } else {
      showNotification(`Patient registered (SMS Failed - check console)`, 'info');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Patient Management</h1>
          <p className="text-slate-500">View and manage patient records</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsAutoFilling(true)}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-200 flex items-center gap-2 transition-all"
          >
            <Sparkles className="w-5 h-5" /> AI Autofill
          </button>
          <button
            onClick={() => { setIsAdding(true); setPrefill({}); setFormKey(k => k + 1); }}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-200 flex items-center gap-2 transition-all"
          >
            <Plus className="w-5 h-5" /> Register Patient
          </button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
            />
          </div>
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-lg border border-slate-200">
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPatients.map(patient => {
          const status = classifyVitals(patient.vitals[0]);
          const statusColors = {
            'Stable': 'bg-emerald-100 text-emerald-700',
            'Under Observation': 'bg-amber-100 text-amber-700',
            'Needs Immediate Attention': 'bg-rose-100 text-rose-700'
          } as const;

          return (
            <Card key={patient.id} className="group hover:border-teal-200">
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-3">
                  <div className="w-12 h-12 bg-teal-50 rounded-full flex items-center justify-center text-teal-600 font-bold">
                    {patient.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{patient.name}</h3>
                    <p className="text-xs text-slate-500">ID: {patient.id}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide ${patient.admitted ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                    {patient.admitted ? 'Admitted' : 'Outpatient'}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-[11px] font-semibold ${statusColors[status.status]}`}>
                    {status.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm text-slate-600 mb-4">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400" />
                  {patient.age} yrs, {patient.gender}
                </div>
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-slate-400" />
                  {patient.bloodGroup}
                </div>
                <div className="flex items-center gap-2 col-span-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  {patient.contact}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-slate-400">BP</p>
                  <p className="font-bold text-slate-700">{patient.vitals[0].bloodPressureSystolic}/{patient.vitals[0].bloodPressureDiastolic}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Temp</p>
                  <p className="font-bold text-slate-700">{patient.vitals[0].temperature}°C</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">SpO2</p>
                  <p className="font-bold text-slate-700">{patient.vitals[0].oxygenLevel}%</p>
                </div>
                <div className="col-span-3 text-left text-xs text-slate-500 mt-2">
                  Status note: {status.summary}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex justify-between items-center z-10">
                <h2 className="text-xl font-bold text-slate-800">
                  {Object.keys(prefill).length > 0 ? 'AI Pre-filled Registration' : 'New Patient Registration'}
                </h2>
                <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form key={formKey} onSubmit={handleAddSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Full Name</label>
                    <input name="name" defaultValue={prefill.name} required className="input-std" placeholder="e.g. Jane Smith" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Age</label>
                    <input name="age" type="number" defaultValue={prefill.age} required className="input-std" placeholder="34" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Gender</label>
                    <select name="gender" defaultValue={prefill.gender || 'Male'} className="input-std">
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Blood Group</label>
                    <select name="bloodGroup" defaultValue={prefill.bloodGroup || 'O+'} className="input-std">
                      {Object.values(BloodGroup).map(bg => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-slate-700">Address</label>
                    <input name="address" defaultValue={prefill.address} required className="input-std" placeholder="123 Street Name" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Contact</label>
                    <input name="contact" defaultValue={prefill.contact || '+918073549903'} required className="input-std" placeholder="+91..." />
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h3 className="text-lg font-bold text-slate-800 mb-4">Initial Vitals</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 flex items-center gap-2">Temp (°C)
                        {temp >= 39 ? (
                          <span className="px-2 py-0.5 text-[10px] rounded-full bg-rose-100 text-rose-700 font-semibold">Critical</span>
                        ) : temp > 37.8 ? (
                          <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-700 font-semibold">Warning</span>
                        ) : null}
                      </label>
                      <input name="temp" type="number" step="0.1" value={temp} onChange={(e) => setTemp(Number(e.target.value))} className="input-std" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">Sys BP</label>
                      <input name="bp_sys" type="number" defaultValue={prefill.vitals?.bloodPressureSystolic || 120} className="input-std" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">Dia BP</label>
                      <input name="bp_dia" type="number" defaultValue={prefill.vitals?.bloodPressureDiastolic || 80} className="input-std" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">Heart Rate</label>
                      <input name="hr" type="number" defaultValue={prefill.vitals?.heartRate || 72} className="input-std" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 flex items-center gap-2">SpO₂ (%)
                        {spo2 < 92 ? (
                          <span className="px-2 py-0.5 text-[10px] rounded-full bg-rose-100 text-rose-700 font-semibold">Critical</span>
                        ) : spo2 < 95 ? (
                          <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-700 font-semibold">Warning</span>
                        ) : null}
                      </label>
                      <input name="spo2" type="number" value={spo2} onChange={(e) => setSpo2(Number(e.target.value))} className="input-std" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500">Sugar (mg/dL)</label>
                      <input name="sugar" type="number" defaultValue={prefill.vitals?.sugarLevel || 95} className="input-std" />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Medical History</label>
                    <textarea name="history" defaultValue={prefill.history} rows={3} className="input-std" placeholder="Previous conditions..."></textarea>
                  </div>
                </div>

                <div className="flex justify-end gap-3">

                  <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-50 rounded-xl transition-all">Cancel</button>
                  <button type="submit" className="px-6 py-2.5 bg-teal-600 text-white font-medium rounded-xl hover:bg-teal-700 shadow-lg shadow-teal-200 transition-all flex items-center gap-2">
                    <Save className="w-5 h-5" /> Save Record
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isAutoFilling && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-xl font-bold text-slate-800">AI Patient Intake</h2>
                </div>
                <button onClick={() => setIsAutoFilling(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-500">
                  Paste a medical note, referral letter, or ambulance transcript below. Our AI will automatically extract patient details.
                </p>
                <textarea
                  className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  placeholder="e.g. John Doe, 45y male, brought in with high fever (39°C) and chest pain. BP 140/90. History of hypertension..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                ></textarea>

                <button
                  onClick={async () => {
                    setIsAnalyzing(true);
                    const data = await parsePatientDetails(noteContent);
                    setIsAnalyzing(false);
                    if (data) {
                      setPrefill(data);
                      if (data.vitals) {
                        setTemp(data.vitals.temperature || 36.5);
                        setSpo2(data.vitals.oxygenLevel || 98);
                      }
                      setFormKey(k => k + 1);
                      setIsAutoFilling(false);
                      setIsAdding(true);
                    }
                  }}
                  disabled={isAnalyzing || !noteContent}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
                >
                  {isAnalyzing ? <Loader className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                  {isAnalyzing ? 'Analyzing Note...' : 'Process & Autofill'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

      </AnimatePresence>

      <style>{`
        .input-std {
          width: 100%;
          padding: 0.5rem 1rem;
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          outline: none;
          transition: all 0.2s;
          color: #0f172a;
        }
        .input-std:focus {
          border-color: #0d9488;
          box-shadow: 0 0 0 2px rgba(13, 148, 136, 0.1);
        }
        .input-std::placeholder {
            color: #94a3b8;
        }
      `}</style>
    </motion.div>
  );
};