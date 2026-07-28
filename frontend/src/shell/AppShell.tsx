import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import { getChats, getUser } from "../api-client";
import type { ChatResponse, UserResponse } from "../types";
import { Footer } from "./Footer";
import { FloatingChatButton, Header, Sidebar } from "./Sidebar";

export function AppShell() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [chats, setChats] = useState<ChatResponse[]>([]);

  useEffect(() => {
    let active = true;
    async function loadShellData() {
      try {
        const [userResponse, chatsResponse] = await Promise.all([getUser(), getChats()]);
        if (active) {
          setUser(userResponse);
          setChats(chatsResponse.items);
        }
      } catch {
        if (active) {
          setUser({ id: "user-001", name: "Matthew Hogger", role: "Solution Architect" });
          setChats([]);
        }
      }
    }
    loadShellData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <Header />
      <Sidebar user={user} chats={chats} />
      <main className="shell-main">
        <div className="content-region">
          <Outlet />
          <Footer />
        </div>
      </main>
      <FloatingChatButton />
    </div>
  );
}
