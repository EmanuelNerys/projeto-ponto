import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { email, password } = await req.json();

    // Find the user by email
    const { data: users } = await supabaseAdmin.auth.admin.listUsers();
    const targetUser = users?.users?.find((u: any) => u.email === email);

    if (!targetUser) {
      return new Response(JSON.stringify({ error: "Credenciais inválidas" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role, is_locked, active_session_id")
      .eq("id", targetUser.id)
      .single();

    if (!profile) {
      return new Response(JSON.stringify({ error: "Perfil não encontrado" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if account is locked
    if (profile.is_locked) {
      return new Response(JSON.stringify({ 
        error: "Conta bloqueada. Solicite ao administrador para resetar sua senha.",
        locked: true 
      }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For employees: check if there's already an active session
    if (profile.role === "employee" && profile.active_session_id && profile.active_session_id !== "") {
      // Lock the account
      await supabaseAdmin
        .from("profiles")
        .update({ is_locked: true, active_session_id: "" })
        .eq("id", targetUser.id);

      // Revoke all sessions
      await supabaseAdmin.auth.admin.signOut(targetUser.id, "global");

      return new Response(JSON.stringify({ 
        error: "Tentativa de login em outro dispositivo detectada. Sua conta foi bloqueada. Solicite ao administrador para resetar sua senha.",
        locked: true 
      }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Proceed with login
    const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Store session ID for employees
    if (profile.role === "employee" && data.session) {
      const sessionId = data.session.access_token.slice(-20);
      await supabaseAdmin
        .from("profiles")
        .update({ active_session_id: sessionId })
        .eq("id", targetUser.id);
    }

    return new Response(JSON.stringify({ session: data.session, user: data.user }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
