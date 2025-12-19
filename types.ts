export enum BloodGroup {
  A_POS = "A+", A_NEG = "A-",
  B_POS = "B+", B_NEG = "B-",
  AB_POS = "AB+", AB_NEG = "AB-",
  O_POS = "O+", O_NEG = "O-"
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  contact: string;
  bloodGroup: BloodGroup;
  vitals: {
    temperature: number; // Celsius
    bloodPressureSystolic: number;
    bloodPressureDiastolic: number;
    heartRate: number;
    oxygenLevel: number;
    sugarLevel: number;
    timestamp: string;
  }[];
  admitted: boolean;
  roomId?: string;
  assignedDoctor?: string;
  assignedDepartment?: string;
  history: string;
}

export interface Room {
  id: string;
  number: string;
  type: 'ICU' | 'General' | 'Private';
  status: 'Available' | 'Occupied' | 'Maintenance';
  currentPatientId?: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  availability: 'Available' | 'In Surgery' | 'Off Duty';
  phone: string; // Added phone number for SMS notifications
}

export interface DiagnosticReport {
  id: string;
  patientId: string;
  timestamp: string;
  imageUrl: string;
  imageType: 'X-Ray' | 'MRI' | 'CT' | 'Skin';
  aiAnalysis: string;
  aiConfidence: number;
  doctorNotes?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'Admin' | 'Doctor' | 'Nurse';
}

export interface BloodBank {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  availableBloodGroups: Partial<Record<BloodGroup, number>>; // Blood group -> units available
  operatingHours: string;
  status: 'Open 24/7' | 'Open' | 'Closed';
  emergencyContact: string;
}

export interface BloodBankSearchResult extends BloodBank {
  distance: number; // Distance in kilometers
}