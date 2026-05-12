export type WorkOrderStatus = 'Pending' | 'In Progress' | 'Completed' | 'Paid' | 'Installments' | 'Cancelled';
export type ServiceType = 'Diagnosis' | 'Repair' | 'Maintenance' | 'Software';

export interface WorkOrder {
  id: string;
  customerName: string;
  vehicle: string;
  serviceType: ServiceType;
  status: WorkOrderStatus;
  issue: string;
  totalCost: number;
  productValue?: number;
  serviceValue?: number;
  installments?: number;
  technician?: string;
  photos?: string[];
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Diagram {
  id: string;
  title: string;
  category: string;
  brand: string;
  model: string;
  fileUrl: string;
  thumbnail: string;
  tags: string[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export type AppointmentType = 'Online' | 'Offline';
export type AppointmentStatus = 'Scheduled' | 'Confirmed' | 'Completed' | 'No Show';

export interface Appointment {
  id: string;
  customerName: string;
  vehicle: string;
  date: string;
  time: string;
  type: AppointmentType;
  status: AppointmentStatus;
  observations: string;
  ownerId: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  document?: string;
  notes?: string;
  ownerId: string;
  createdAt: string;
}
