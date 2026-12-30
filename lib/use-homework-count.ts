"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "./supabase";
import { HOMEWORK_CHANGED } from "./homework";

// Số bài chưa nộp của người đang đăng nhập (giáo viên không được giao bài nên luôn là 0)
export function useHomeworkCount(path: string) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          if (active) setCount(0);
          return;
        }
        const result = await supabase
          .from("assignment_students")
          .select("assignment_id", { count: "exact", head: true })
          .eq("student_id", data.session.user.id)
          .eq("status", "assigned");
        if (active && !result.error) setCount(result.count ?? 0);
      } catch {
        // Lỗi mạng: giữ số cũ
      }
    }
    load();

    let unsubscribe = () => {};
    try {
      // setTimeout: không gọi Supabase ngay bên trong hàm báo đăng nhập/đăng xuất
      const { data } = getSupabase().auth.onAuthStateChange(() => setTimeout(load, 0));
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {}
    const timer = setInterval(load, 60000);
    window.addEventListener("focus", load);
    window.addEventListener(HOMEWORK_CHANGED, load);
    return () => {
      active = false;
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener("focus", load);
      window.removeEventListener(HOMEWORK_CHANGED, load);
    };
  }, [path]);

  return count;
}
