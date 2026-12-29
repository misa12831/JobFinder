import React, { useEffect, useState } from "react";
import { api } from "./api/client";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import type { User } from "./types/user";
import { ApiError } from "./api/ApiError";

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [startupError, setStartupError] = useState("");
  useEffect(() => {
    api<User>("/me")
      .then(setUser)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) {
        }
        else if (e instanceof Error) {
          setStartupError(e.message);
        }
        else {
          setStartupError("Ett oväntat fel uppstod.");
        }
        setUser(null);
      });
  }, []);
  if (user === undefined)
    return (
      <main className="center" role="status">
        Ansluter till JobFinder…
      </main>
    );
  if (!user)
    return (
      <>
        {startupError && (
          <p className="startup-error" role="alert">
            {startupError}
          </p>
        )}
        <AuthPage
          onLogin={(u) => {
            setStartupError("");
            setUser(u);
          }}
        />
      </>
    );
  return <DashboardPage user={user} onLogout={() => setUser(null)} />;
}
