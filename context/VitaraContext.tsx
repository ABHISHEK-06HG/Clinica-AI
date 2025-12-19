import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Patient, Room, Doctor, DiagnosticReport, User, BloodGroup } from '../types';

interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface VitaraContextType {
  user: User | null;
  login: (email: string) => void;
  logout: () => void;
  patients: Patient[];
  addPatient: (patient: Patient) => void;
  updatePatient: (id: string, data: Partial<Patient>) => void;
  deletePatient: (id: string) => void;
  rooms: Room[];
  assignRoom: (roomId: string, patientId: string) => void;
  doctors: Doctor[];
  reports: DiagnosticReport[];
  addReport: (report: DiagnosticReport) => void;
  notifications: Notification[];
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeNotification: (id: string) => void;
}

const VitaraContext = createContext<VitaraContextType | undefined>(undefined);

// Mock Data
const MOCK_PATIENTS: Patient[] = [
  {
    id: '1',
    name: 'Sarah Conner',
    age: 34,
    gender: 'Female',
    address: '123 Cyberdyne Ave',
    contact: '+918073549903', // Verified
    bloodGroup: BloodGroup.O_NEG,
    vitals: [{
      temperature: 37.2,
      bloodPressureSystolic: 120,
      bloodPressureDiastolic: 80,
      heartRate: 72,
      oxygenLevel: 98,
      sugarLevel: 95,
      timestamp: new Date().toISOString()
    }],
    admitted: true,
    roomId: '101',
    assignedDoctor: 'd1',
    history: 'Mild hypertension.'
  },
  {
    id: '2',
    name: 'John Doe',
    age: 45,
    gender: 'Male',
    address: '45 Elm St',
    contact: '+919980099053', // Verified
    bloodGroup: BloodGroup.A_POS,
    vitals: [{
      temperature: 38.5,
      bloodPressureSystolic: 140,
      bloodPressureDiastolic: 90,
      heartRate: 88,
      oxygenLevel: 96,
      sugarLevel: 110,
      timestamp: new Date().toISOString()
    }],
    admitted: false,
    history: 'None'
  }
];

const MOCK_ROOMS: Room[] = [
  { id: '101', number: '101', type: 'ICU', status: 'Occupied', currentPatientId: '1' },
  { id: '102', number: '102', type: 'ICU', status: 'Available' },
  { id: '201', number: '201', type: 'General', status: 'Available' },
  { id: '202', number: '202', type: 'General', status: 'Maintenance' },
  { id: '301', number: '301', type: 'Private', status: 'Available' },
];

const MOCK_DOCTORS: Doctor[] = [
  { id: 'd1', name: 'Dr. Abhishek HG', specialty: 'Cardiology', availability: 'Available', phone: '+918073549903' },
  { id: 'd2', name: 'Dr. Hitesh Kumar', specialty: 'General Physician', availability: 'Available', phone: '+919980099053' },
  { id: 'd3', name: 'Dr. Aman Pandey', specialty: 'Orthopedic Specialist', availability: 'Available', phone: '+919606425540' },
  { id: 'd4', name: 'Dr. Hrishikesh Rao', specialty: 'Neurology', availability: 'Available', phone: '+917985753569' },
];

export const VitaraProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [patients, setPatients] = useState<Patient[]>(MOCK_PATIENTS);
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [doctors] = useState<Doctor[]>(MOCK_DOCTORS);
  const [reports, setReports] = useState<DiagnosticReport[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const login = (email: string) => {
    setUser({ id: 'u1', email, name: 'Admin User', role: 'Admin' });
  };

  const logout = () => setUser(null);

  const addPatient = (patient: Patient) => {
    setPatients(prev => [patient, ...prev]);
  };

  const updatePatient = (id: string, data: Partial<Patient>) => {
    setPatients(prev => prev.map(p => p.id === id ? { ...p, ...data } : p));
  };

  const deletePatient = (id: string) => {
    setPatients(prev => prev.filter(p => p.id !== id));
  };

  const assignRoom = (roomId: string, patientId: string) => {
    setRooms(prev => prev.map(r => {
      if (r.id === roomId) return { ...r, status: 'Occupied', currentPatientId: patientId };
      if (r.currentPatientId === patientId) return { ...r, status: 'Available', currentPatientId: undefined };
      return r;
    }));
    updatePatient(patientId, { roomId, admitted: true });
  };

  const addReport = (report: DiagnosticReport) => {
    setReports(prev => [report, ...prev]);
  };

  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <VitaraContext.Provider value={{
      user, login, logout,
      patients, addPatient, updatePatient, deletePatient,
      rooms, assignRoom,
      doctors,
      reports, addReport,
      notifications, showNotification, removeNotification
    }}>
      {children}
    </VitaraContext.Provider>
  );
};

export const useVitara = () => {
  const context = useContext(VitaraContext);
  if (!context) throw new Error("useVitara must be used within a VitaraProvider");
  return context;
};
