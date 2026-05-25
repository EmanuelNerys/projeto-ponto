CREATE POLICY "Users can update company time entries"
ON public.time_entries
FOR UPDATE
TO authenticated
USING (employee_id IN (SELECT id FROM employees WHERE company_id = get_user_company_id(auth.uid())))
WITH CHECK (employee_id IN (SELECT id FROM employees WHERE company_id = get_user_company_id(auth.uid())));