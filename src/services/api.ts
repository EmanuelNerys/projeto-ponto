import { supabase } from '@/integrations/supabase/client';
import type { Employee, TimeEntry } from '@/types';

export async function getCompanyId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single();
  
  return profile?.company_id ?? null;
}

// Employees
export async function fetchEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('nome');
  
  if (error) throw error;
  return (data ?? []) as Employee[];
}

export async function createEmployee(employee: Omit<Employee, 'id' | 'created_at' | 'company_id'>): Promise<Employee> {
  const companyId = await getCompanyId();
  if (!companyId) throw new Error('Empresa não encontrada');
  
  const { data, error } = await supabase
    .from('employees')
    .insert({ ...employee, company_id: companyId })
    .select()
    .single();
  
  if (error) throw error;
  return data as Employee;
}

export async function updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee> {
  const { data, error } = await supabase
    .from('employees')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data as Employee;
}

export async function deleteEmployee(id: string): Promise<void> {
  const { error } = await supabase
    .from('employees')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// Time Entries
function singleGeoAttempt(timeout: number): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout, maximumAge: 0 }
    );
  });
}

export async function getGeolocation(): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  const MAX_ATTEMPTS = 3;
  let best: { latitude: number; longitude: number; accuracy: number } | null = null;

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const result = await singleGeoAttempt(10000);
    if (!result) continue;
    if (!best || result.accuracy < best.accuracy) {
      best = result;
    }
    // If accuracy is good enough (<100m), stop early
    if (best.accuracy <= 100) break;
  }

  return best;
}

export async function clockIn(employeeId: string, coords?: { latitude: number; longitude: number; accuracy?: number } | null): Promise<TimeEntry> {
  const now = new Date();
  const data_entry = now.toISOString().split('T')[0];
  const hora = now.toTimeString().split(' ')[0];
  
  // Check last entry to determine tipo
  const { data: lastEntry } = await supabase
    .from('time_entries')
    .select('tipo')
    .eq('employee_id', employeeId)
    .eq('data', data_entry)
    .order('hora', { ascending: false })
    .limit(1)
    .single();
  
  const tipo = (!lastEntry || lastEntry.tipo === 'saida') ? 'entrada' : 'saida';
  
  const { data, error } = await supabase
    .from('time_entries')
    .insert({
      employee_id: employeeId,
      tipo,
      data: data_entry,
      hora,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      accuracy: coords?.accuracy ?? null,
    })
    .select()
    .single();
  
  if (error) throw error;
  return data as TimeEntry;
}

export async function fetchTimeEntries(employeeId?: string, startDate?: string, endDate?: string): Promise<TimeEntry[]> {
  let query = supabase
    .from('time_entries')
    .select('*')
    .order('data', { ascending: false })
    .order('hora', { ascending: false });
  
  if (employeeId) query = query.eq('employee_id', employeeId);
  if (startDate) query = query.gte('data', startDate);
  if (endDate) query = query.lte('data', endDate);
  
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as TimeEntry[];
}

// Work calculations
export function calculateWorkedHours(entries: TimeEntry[]): number {
  const byDate = entries.reduce((acc, entry) => {
    if (!acc[entry.data]) acc[entry.data] = [];
    acc[entry.data].push(entry);
    return acc;
  }, {} as Record<string, TimeEntry[]>);

  let totalMinutes = 0;

  for (const dateEntries of Object.values(byDate)) {
    const sorted = dateEntries.sort((a, b) => a.hora.localeCompare(b.hora));
    
    for (let i = 0; i < sorted.length - 1; i += 2) {
      if (sorted[i].tipo === 'entrada' && sorted[i + 1]?.tipo === 'saida') {
        const [h1, m1] = sorted[i].hora.split(':').map(Number);
        const [h2, m2] = sorted[i + 1].hora.split(':').map(Number);
        totalMinutes += (h2 * 60 + m2) - (h1 * 60 + m1);
      }
    }
  }

  return totalMinutes / 60;
}

export function calculateOvertime(workedHours: number, expectedHoursPerDay: number, workDays: number): number {
  const expected = expectedHoursPerDay * workDays;
  return Math.max(0, workedHours - expected);
}

export function calculateLateMinutes(entries: TimeEntry[], startTime: string): number {
  const entradas = entries.filter(e => e.tipo === 'entrada');
  const uniqueDates = [...new Set(entradas.map(e => e.data))];
  
  let totalLate = 0;
  const [expectedH, expectedM] = startTime.split(':').map(Number);

  for (const date of uniqueDates) {
    const firstEntry = entradas
      .filter(e => e.data === date)
      .sort((a, b) => a.hora.localeCompare(b.hora))[0];
    
    if (firstEntry) {
      const [h, m] = firstEntry.hora.split(':').map(Number);
      const diff = (h * 60 + m) - (expectedH * 60 + expectedM);
      if (diff > 0) totalLate += diff;
    }
  }

  return totalLate;
}

export function formatHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}min`;
}
