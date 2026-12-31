"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "./supabase";
import { defaultCharacter, type Character } from "./character";

// Bộ đồ khởi đầu trong bảng items, theo giới tính
function starterAppearance(gender: Character["gender"]) {
  const female = gender === "female";
  return {
    gender, skin: "skin_1", expression: "expr_default", eye: "eye_1", brow: "brow_1", lip: "lip_1", blush: "blush_soft", hair_color: "hair_1",
    bangs: female ? "f_bangs_air" : "m_bangs_natural",
    back_hair: female ? "f_back_medium" : "m_back_short",
    top: female ? "f_top_tshirt" : "m_top_tank",
    bottom: female ? "f_bottom_denim" : "m_bottom_shorts",
    shoes: female ? "f_shoes_sneaker" : "m_shoes_white",
    accessory: null,
  };
}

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
      const look = await supabase.from("appearances").select("gender").eq("user_id", auth.session.user.id).maybeSingle();
      if (look.error) return setError(viError(look.error.message));
      setError("");
      const next: Character = { ...defaultCharacter, gender: look.data?.gender === "male" ? "male" : "female" };
      if (data) Object.assign(next, { skin: data.skin, hair: data.hair, shirt: data.shirt });
      setCharacter(next);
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
    if (next.gender !== character.gender) {
      const result = await getSupabase().rpc("save_appearance", { p: starterAppearance(next.gender) });
      if (result.error) return viError(result.error.message);
    }
    await load();
    return "";
  }

  return { character, wallet, error, save };
}
