import React, { useState } from "react";
import { api, login } from "../api/client";
import type { User } from "../types/user";
import { ApiError } from "../api/ApiError";

interface AuthPageProps {
  onLogin: (User: User) => void;
}

export default function AuthPage({ onLogin }: AuthPageProps) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event:React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = form.get("username");
    const password = form.get("password");
    if(typeof username !== "string" || 
      typeof password !== "string"){
      setError("Ogiligt användarnamn eller lösenord.");
      return;
    }
    if(username.trim().length === 0 || password.length === 0){
      setError("Användarnamn och lösenord måste anges.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (register)
        await api("/register", {
          method: "POST",
          body: { username, password },
        });
        const user = await login(username.trim(), password);
        if(user === null){
          throw new Error("Inloggning misslyckades.");
        }
      onLogin(user);
    } catch (e) {
        if(e instanceof ApiError && e.status === 401){
          setError("Fel användarnamn eller lösenord.")
        }
        else if(e instanceof ApiError && e.status === 403){
          setError("Åtkomst nekad.")
        }
        else if(e instanceof Error){
          setError(e.message);
        }
        else{
          setError("Ett oväntat fel uppstod.")
        }
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-intro">
        <a className="brand" href="/">
          {" "}
          <span className="brand-icon" aria-hidden="true">
            J
          </span>{" "}
          JobFinder
        </a>
        <div>
          <h1>Nästa steg i din karriär.</h1>
          <p>
            Sök i Platsbankens annonser, spara dina favoriter och håll koll på
            dina ansökningar på ett ställe.
          </p>
        </div>
        <p className="auth-footer">
          Jobbannonser från JobTech / Arbetsförmedlingen
        </p>
      </section>
      <section className="auth-form">
        <form onSubmit={(submit)}>
          <h2>{register ? "Skapa konto" : "Välkommen tillbaka"}</h2>
          <p className="muted">
            {register
              ? "Kom igång med din personliga jobbsökning."
              : "Logga in för att fortsätta din jobbsökning."}
          </p>
          <label>
            Användarnamn
            <input
              name="username"
              required
              autoComplete="username"
              maxLength={50}
            />
          </label>
          <label>
            Lösenord
            <input
              name="password"
              type="password"
              required
              minLength={register ? 8 : undefined}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary full" disabled={busy}>
            {busy ? "Vänta…" : register ? "Skapa konto" : "Logga in"}
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register
              ? "Har du redan ett konto? Logga in"
              : "Inget konto? Registrera dig"}
          </button>
        </form>
      </section>
    </main>
  );
}
