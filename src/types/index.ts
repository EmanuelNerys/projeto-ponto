export interface Company {
  id: string;
  name: string;
  created_at: string;
}

export interface Employee {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  hora_inicio_jornada: string; // HH:mm
  hora_fim_jornada: string;   // HH:mm
  company_id: string;
  created_at: string;
}

export interface TimeEntry {
  id: string;
  employee_id: string;
  tipo: 'entrada' | 'saida';
  data: string;       // YYYY-MM-DD
  hora: string;        // HH:mm:ss
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  company_id: string;
  role: string;
  created_at: string;
}

export interface WorkSummary {
  employee: Employee;
  totalHours: number;
  overtime: number;
  lateMinutes: number;
  absences: number;
  entries: TimeEntry[];
}

export interface AdjustmentRequest {
  id: string;
  time_entry_id: string;
  employee_id: string;
  requested_hora: string;
  requested_tipo: string;
  motivo: string;
  status: 'pendente' | 'aprovado' | 'rejeitado';
  admin_notes: string | null;
  created_at: string;
  resolved_at: string | null;
}
