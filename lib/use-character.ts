"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "./supabase";
import { defaultCharacter, type Character } from "./character";

// Đọc nhân vật của chính người đang đăng nhập
export function useCharacter() {
  const [character, setCharacter] = useState<Character>(defaultCharacter);
  const [wallet, setWallet] = useState<{ xp: number; coins: number } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) return;
      const { data, error } = await supabase
        .from("characters")
        .select("skin, hair, shirt, xp, coins")
        .eq("user_id", auth.session.user.id)
        .maybeSingle();
      if (error) return setError(viError(error.message));
      setError("");
      if (data) setCharacter({ ...defaultCharacter, skin: data.skin, hair: data.hair, shirt: data.shirt });
      setWallet({ xp: data?.xp ?? 0, coins: data?.coins ?? 0 });
    } catch (err) {
      setError(viError((err as Error).message));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(next: Character) {
    const { error } = await getSupabase().rpc("save_character", { p_skin: next.skin, p_hair: next.hair, p_shirt: next.shirt });
    if (error) return viError(error.message);
    await load();
    return "";
  }

  return { character, wallet, error, save };
}
