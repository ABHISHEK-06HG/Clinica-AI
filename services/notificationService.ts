import { Patient, Room, Doctor, BloodGroup } from '../types';
import { searchBloodBanks } from './bloodBankService';

const PORTS = [4000, 3000, 4001, 3001, 4002, 4003, 3002, 3004, 3005, 3006, 3007, 3008, 3009, 3010];
const URLS = PORTS.map(p => `http://localhost:${p}/api/send-sms`);

export type VitalsStatus = 'Stable' | 'Under Observation' | 'Needs Immediate Attention';

export const classifyVitals = (vitals: Patient['vitals'][number]): { status: VitalsStatus; summary: string } => {
  const flags: string[] = [];

  if (vitals.temperature >= 39 || vitals.heartRate >= 120 || vitals.oxygenLevel < 92) {
    return { status: 'Needs Immediate Attention', summary: 'Elevated temp or heart rate with low oxygen detected' };
  }

  if (vitals.temperature > 37.8) flags.push('Fever');
  if (vitals.bloodPressureSystolic > 140 || vitals.bloodPressureDiastolic > 90) flags.push('High BP');
  if (vitals.oxygenLevel < 95) flags.push('Low SpO₂');
  if (vitals.sugarLevel > 200 || vitals.sugarLevel < 70) flags.push('Sugar imbalance');

  if (flags.length === 0) return { status: 'Stable', summary: 'Vitals within comfort range' };
  if (flags.length <= 2) return { status: 'Under Observation', summary: flags.join(', ') };
  return { status: 'Needs Immediate Attention', summary: flags.join(', ') };
};

export const detectDepartment = (patient: Patient): string => {
  const vitals = patient.vitals[0];
  const history = (patient.history || '').toLowerCase();

  if (history.includes('chest pain')) return 'Cardiology';

  if (
    vitals.oxygenLevel < 94 ||
    vitals.bloodPressureSystolic > 140 ||
    vitals.bloodPressureSystolic < 90 ||
    vitals.heartRate > 110
  ) {
    return 'Cardiology';
  }
  if (vitals.sugarLevel > 180 || vitals.sugarLevel < 70) {
    return 'Endocrinology';
  }
  if (history.includes('trauma') || history.includes('fracture') || history.includes('injury')) {
    return 'Orthopedics';
  }
  return 'General Medicine';
};

export const triagePatient = (patient: Patient): { status: VitalsStatus; department: string; summary: string } => {
  const vitals = patient.vitals[0];
  const status = classifyVitals(vitals);
  const department = detectDepartment(patient);
  return { status: status.status, department, summary: status.summary };
};

export const generatePatientAdmissionSMS = (patient: Patient): string => {
  const vitals = patient.vitals[0];
  return `
[VITARA ALERT] New Patient Registered
Name: ${patient.name}
Age/Gender: ${patient.age}/${patient.gender}
Condition: ${vitals.temperature > 37.5 ? 'High Fever' : 'Stable'}
Vitals: BP ${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic}, HR ${vitals.heartRate}
Contact: ${patient.contact}
  `.trim();
};

export const generatePatientWelcomeSMS = (patient: Patient, status: VitalsStatus): string => {
  return `Hello ${patient.name}, your initial health check is complete. Our medical team is reviewing your details and will assist you shortly. Thank you for trusting Vitara Medical AI.`;
};

export const generateRoomAllocationSMS = (patient: Patient, room: Room): string => {
  const lines = [
    'Room Allocation Update',
    `Patient: ${patient.name}`,
    `Bed: ${room.number} (${room.type})`
  ];
  return lines.join('\n');
};

export const generateDoctorAssignmentSMS = (patient: Patient, doctor: Doctor, department: string): string => {
  return `Your bed has been successfully allocated in the ${department} Department. You have been assigned to ${doctor.name}. Our medical team will assist you shortly. — Vitara Medical AI`;
};

export const generatePatientAllocationSMS = (patient: Patient, doctor: Doctor, room: Room, department: string): string => {
  return `Your bed has been successfully allocated in the ${department} Department. You have been assigned to ${doctor.name}. Bed Number: ${room.number}. Our medical team will assist you shortly. — Vitara Medical AI`;
};

export const recommendNearestBloodBank = (bloodGroup: BloodGroup, location: string) => {
  const results = searchBloodBanks(bloodGroup, location);
  return results[0];
};

export const sendSMS = async (to: string, body: string): Promise<boolean> => {
  const logsRaw = localStorage.getItem('vitara_sms_logs') || '[]';
  const logs = JSON.parse(logsRaw) as Array<{ to: string; body: string; success: boolean; timestamp: string }>;
  for (const url of URLS) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, body })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        logs.unshift({ to, body, success: true, timestamp: new Date().toISOString() });
        localStorage.setItem('vitara_sms_logs', JSON.stringify(logs.slice(0, 50)));
        return true;
      } else {
        console.warn("SMS Failed:", data.error);
        logs.unshift({ to, body: `[FAILED: ${data.error || 'Unknown'}] ${body}`, success: false, timestamp: new Date().toISOString() });
        localStorage.setItem('vitara_sms_logs', JSON.stringify(logs.slice(0, 50)));
        return false;
      }
    } catch { }
  }
  console.log(`[FALLBACK - DEMO MODE] To: ${to}, Body: ${body}`);
  logs.unshift({ to, body, success: false, timestamp: new Date().toISOString() });
  localStorage.setItem('vitara_sms_logs', JSON.stringify(logs.slice(0, 50)));
  return false;
};

export const getSMSLogs = (): Array<{ to: string; body: string; success: boolean; timestamp: string }> => {
  try {
    const raw = localStorage.getItem('vitara_sms_logs') || '[]';
    return JSON.parse(raw);
  } catch {
    return [];
  }
};