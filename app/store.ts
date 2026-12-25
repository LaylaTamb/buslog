import { createClient } from "@supabase/supabase-js";
import { url, key } from "./config";
import { useEffect, useState } from "react";
import { Diary, empty } from "./model";
const db = createClient(url, key, { auth: { storageKey: "buslog-session" } });
const local = "buslog-v1";
export function useDiary() {
  const [data, set] = useState(empty),
    [busy, wait] = useState(true),
    [uid, user] = useState(""),
    [rev, revision] = useState(0),
    [message, msg] = useState("");
  useEffect(() => {
    let alive = true,
      current = "";
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") return;
      const id = session?.user.id || "";
      if (event !== "INITIAL_SESSION") {
        if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && id !== current))
          location.reload();
        return;
      }
      async function load() {
        try {
          current = id;
          user(id);
          if (!id)
            set(JSON.parse(localStorage.getItem(local) || "null") || empty);
          else {
            const { data, error } = await db
              .from("buslog_diaries")
              .select("diary,revision")
              .eq("user_id", id)
              .maybeSingle();
            if (error) throw error;
            if (alive) {
              set(data?.diary || empty);
              revision(data?.revision || 0);
            }
          }
          if (alive) wait(false);
        } catch {
          msg(
            "Não foi possível carregar o diário. Recarregue a página para tentar de novo.",
          );
        }
      }
      if (alive) void load();
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);
  async function save(next: Diary) {
    if (busy) return false;
    wait(true);
    try {
      if (!uid) localStorage.setItem(local, JSON.stringify(next));
      else {
        const row = { user_id: uid, revision: rev + 1, diary: next };
        const table = db.from("buslog_diaries");
        const { error } = await (
          rev
            ? table.update(row).eq("user_id", uid).eq("revision", rev)
            : table.insert(row)
        )
          .select("revision")
          .single();
        if (error) throw error;
        revision(rev + 1);
      }
      set(next);
      return true;
    } catch {
      alert(
        "Não foi possível salvar. Confira a conexão e o espaço disponível. Se editou em outro dispositivo, recarregue antes de tentar de novo.",
      );
      return false;
    } finally {
      wait(false);
    }
  }
  async function login(name: string, password: string) {
    const { error } = await db.auth.signInWithPassword({
      email: name.trim().toLowerCase() + "@internal.invalid",
      password,
    });
    if (error) alert("Confira seu usuário, senha e conexão.");
  }
  return {
    data,
    busy,
    uid,
    message,
    save,
    login,
    logout: () => db.auth.signOut({ scope: "local" }),
    local: () =>
      JSON.parse(localStorage.getItem(local) || "null") as Diary | null,
  };
}
