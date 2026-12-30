"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "./supabase";

export type Profile = {
  full_name: string;
  role: "student" | "teacher";
  status: "pending" | "approved" | "disabled";
};

export function useProfile() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) {
        setProfile(null);
      } else {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role, status")
          .eq("id", auth.session.user.id)
          .single();
        if (error) setError(viError(error.message));
        else setProfile(data as Profile);
      }
    } catch (err) {
      setError(viError((err as Error).message));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function signOut() {
    await getSupabase().auth.signOut();
    setProfile(null);
    setError("");
  }

  return { loading, profile, error, load, signOut };
}
