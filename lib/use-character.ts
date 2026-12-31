"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, viError } from "./supabase";
import { defaultCharacter, starter, wearSlots, type Character, type WearSlot } from "./character";

// Các ô chưa đổi được trên giao diện, giữ nguyên giá trị đang có trong database
const rest = { skin: "skin_1", expression: "expr_default", eye: "eye_1", brow: "brow_1", lip: "lip_1", blush: "blush_soft", hair_color: "hair_1", accessory: null as string | null };
type Row = typeof rest & Record<WearSlot, string> & { gender: string };
const columns = ["gender", ...Object.keys(rest), ...wearSlots].join(", ");

// Đọc nhân vật của chính người đang đăng nhập
export function useCharacter() {
  const [character, setCharacter] = useState<Character>(defaultCharacter);
  const [wallet, setWallet] = useState<{ xp: number; coins: number } | null>(null);
  const [row, setRow] = useState<Row | null>(null);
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
      const look = await supabase.from("appearances").select(columns).eq("user_id", auth.session.user.id).maybeSingle();
      if (look.error) return setError(viError(look.error.message));
      setError("");
      const seen = look.data as unknown as Row | null, gender = seen?.gender === "male" ? "male" : "female";
      const next: Character = { ...defaultCharacter, ...starter[gender], gender };
      if (seen) for (const slot of wearSlots) next[slot] = seen[slot];
      setRow(seen);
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
    if (next.gender !== character.gender || wearSlots.some((slot) => next[slot] !== character[slot])) {
      const keep = row ? Object.fromEntries((Object.keys(rest) as (keyof typeof rest)[]).map((k) => [k, row[k]])) : rest;
      const wear = Object.fromEntries(wearSlots.map((slot) => [slot, next[slot]]));
      const result = await getSupabase().rpc("save_appearance", { p: { ...keep, ...wear, gender: next.gender } });
      if (result.error) return viError(result.error.message);
    }
    await load();
    return "";
  }

  return { character, wallet, error, save };
}

export type Item = { id: string; slot: WearSlot; gender: string | null; name_vi: string };

// Tủ đồ: món khởi đầu và món người chơi đã mở khóa
export async function loadWardrobe(): Promise<Item[]> {
  const supabase = getSupabase();
  const [items, owned] = await Promise.all([
    supabase.from("items").select("id, slot, gender, name_vi, is_starter").eq("active", true).in("slot", [...wearSlots]).order("sort"),
    supabase.from("user_items").select("item_id"),
  ]);
  if (items.error) throw new Error(items.error.message);
  if (owned.error) throw new Error(owned.error.message);
  const mine = new Set((owned.data ?? []).map((o) => o.item_id));
  return (items.data ?? []).filter((i) => i.is_starter || mine.has(i.id)) as Item[];
}
