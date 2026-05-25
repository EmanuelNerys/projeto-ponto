
CREATE TABLE public.adjustment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  time_entry_id uuid NOT NULL REFERENCES public.time_entries(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  requested_hora text NOT NULL,
  requested_tipo text NOT NULL,
  motivo text NOT NULL,
  status text NOT NULL DEFAULT 'pendente',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

ALTER TABLE public.adjustment_requests ENABLE ROW LEVEL SECURITY;

-- Employees (via company) can view their own requests
CREATE POLICY "Users can view company adjustment requests"
ON public.adjustment_requests FOR SELECT TO authenticated
USING (employee_id IN (SELECT id FROM employees WHERE company_id = get_user_company_id(auth.uid())));

-- Employees can create requests for company employees
CREATE POLICY "Users can create adjustment requests"
ON public.adjustment_requests FOR INSERT TO authenticated
WITH CHECK (employee_id IN (SELECT id FROM employees WHERE company_id = get_user_company_id(auth.uid())));

-- Users can update company adjustment requests (admin will approve/reject)
CREATE POLICY "Users can update company adjustment requests"
ON public.adjustment_requests FOR UPDATE TO authenticated
USING (employee_id IN (SELECT id FROM employees WHERE company_id = get_user_company_id(auth.uid())));
