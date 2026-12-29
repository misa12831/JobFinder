import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api/client";
import JobMap from "../components/JobMap";
import { statuses, place, date, externalUrl } from "../utils/jobDisplay";
import type { User } from "../types/user";
import { ApiError } from "../api/ApiError";
import { Job, SavedJob, SearchResult } from "../types/job";
import type { Profile } from "../types/profiles";
import type { Tab } from "../types/tab";



interface DashboardPageProps {
  user: User;
  onLogout: () => void;
}

export default function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const [tab, setTab] = useState<Tab>("search");
  const [query, setQuery] = useState("");
  const [committed, setCommitted] = useState("");
  const [hits, setHits] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [demo, setDemo] = useState(false);
  const [saved, setSaved] = useState<SavedJob[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [city, setCity] = useState("");
  const [exp, setExp] = useState("any");
  const [statusFilter, setStatusFilter] = useState("any");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState("details");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profileName, setProfileName] = useState("");
  const [mailSelection, setMailSelection] = useState<string[]>([]);
  const request = useRef(0);

  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      onLogout();
    } else if (e instanceof Error) {
      setError(e.message);
    } else {
      setError("Ett oväntat fel uppstod.");
    }
  }
  async function refreshSaved() {
    setSaved(await api<SavedJob[]>("/saved") ?? []);
  }
  async function refreshProfiles() {
    setProfiles(await api<Profile[]>("/profiles") ?? []);
  }
  useEffect(() => {
    refreshSaved().catch(fail);
    refreshProfiles().catch(fail);
    search("", 0);
    return () => {
      request.current++;
    };
  }, []);

  async function search(term = query, nextOffset = 0) {
    const sequence = ++request.current;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const result = await api<SearchResult>(
        "/jobs?" + new URLSearchParams({ q: term, offset: String(nextOffset) }),
      );
      if (sequence !== request.current) return;
      if (result === null) {
        throw new Error("Sökningen misslyckades.");
      }
      setHits(result.hits);
      setTotal(result.total);
      setOffset(nextOffset);
      setDemo(result.demo);
      setCommitted(term);
      setCity("");
      setSelectedId(null);
    } catch (e) {
      if (sequence === request.current) fail(e);
    } finally {
      if (sequence === request.current) setLoading(false);
    }
  }

  const savedById = useMemo(
    () => new Map(saved.map((entry) => [entry.id, entry])),
    [saved],
  );
  const source = useMemo(
    () => (tab === "saved" ? saved.map((entry) => entry.job) : hits),
    [tab, saved, hits],
  );
  const cities = useMemo(
    () =>
      [...new Set(source.map(place))].sort((a, b) => a.localeCompare(b, "sv")),
    [source],
  );
  const filtered = useMemo(
    () =>
      source.filter(
        (job) =>
          (!city || place(job) === city) &&
          (exp === "any" ||
            (exp === "yes"
              ? job.experience_required === true
              : job.experience_required === false)) &&
          (tab !== "saved" ||
            statusFilter === "any" ||
            savedById.get(job.id)?.status === statusFilter),
      ),
    [source, city, exp, tab, statusFilter, savedById],
  );
  const selected = filtered.find((job) => job.id === selectedId) || filtered[0];
  const entry = selected && savedById.get(selected.id);

  function changeTab(next: Tab) {
    setTab(next);
    setCity("");
    setExp("any");
    setStatusFilter("any");
    setSelectedId(null);
    setView("details");
    setError("");
    setNotice("");
  }
  function selectJob(id: string) {
    setSelectedId(id);
    setView("details");
  }
  async function action(fn: () => Promise<unknown>, message?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      if (message) setNotice(message);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  const jobPath = (id: string) => "/saved/" + encodeURIComponent(id);
  function toggle(job: { id: string }) {
    const found = savedById.has(job.id);
    return action(
      async () => {
        await api(
          found ? jobPath(job.id) : "/saved",
          found ? { method: "DELETE" } : { method: "POST", body: job },
        );
        await refreshSaved();
      },
      found ? "Annonsen har tagits bort." : "Annonsen har sparats.",
    );
  }
  function submitSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    search(query.trim());
  }
  function useProfile(profile: { keywords: string }) {
    setQuery(profile.keywords);
    changeTab("search");
    search(profile.keywords);
  }
  async function mailSelected() {
    const ids = mailSelection.filter((id) => savedById.has(id));
    if (
      !ids.length ||
      !window.confirm(
        "Skicka " +
          ids.length +
          " kalenderpåminnelser till den konfigurerade e-postadressen?",
      )
    )
      return;
    await action(async () => {
      let sent = 0;
      try {
        for (const id of ids) {
          await api(jobPath(id) + "/reminder", { method: "POST" });
          sent++;
          setMailSelection((current) =>
            current.filter((value) => value !== id),
          );
        }
      } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 401) {
          throw e;
        } else if (e instanceof Error) {
        throw new Error(
            sent + " av " + ids.length + " påminnelser skickades. " + e.message,
          );
        }
      }
      setNotice(sent + " kalenderpåminnelser skickades.");
    });
  }
  async function addProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await action(async () => {
      await api("/profiles", {
        method: "POST",
        body: { name: profileName, keywords: query.trim() },
      });
      await refreshProfiles();
      setProfileName("");
    }, "Sökprofil sparad.");
  }
  const userInitial = user.username.slice(0, 1).toUpperCase();

  return (
    <>
      <a className="skip" href="#main">
        Hoppa till huvudinnehållet
      </a>
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              J
            </span>{" "}
            JobFinder
          </div>
          <nav aria-label="Huvudnavigation">
            <button
              aria-current={tab === "search" ? "page" : undefined}
              onClick={() => changeTab("search")}
            >
              Hitta jobb
            </button>
            <button
              aria-current={tab === "saved" ? "page" : undefined}
              onClick={() => changeTab("saved")}
            >
              Sparade <span className="nav-count">{saved.length}</span>
            </button>
            <button
              aria-current={tab === "profiles" ? "page" : undefined}
              onClick={() => changeTab("profiles")}
            >
              Sökprofiler
            </button>
          </nav>
          <div className="account">
            <span className="avatar" aria-hidden="true">
              {userInitial}
            </span>
            <span>{user.username}</span>
            <button
              className="subtle"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await api("/logout", { method: "POST" });
                  onLogout();
                })
              }
            >
              Logga ut
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="workspace">
        <div className="page-title">
          <div>
            <h1>
              {tab === "search"
                ? "Hitta ditt nästa jobb"
                : tab === "saved"
                  ? "Dina sparade annonser"
                  : "Dina sökprofiler"}
            </h1>
            <p className="muted">
              {tab === "search"
                ? "Utforska aktuella jobbannonser från Platsbanken."
                : tab === "saved"
                  ? "Följ dina ansökningar och viktiga datum."
                  : "Återanvänd dina vanligaste sökfraser."}
            </p>
          </div>
          {demo && (
            <span className="tag warning">
              Testdata – inte aktuella annonser
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div role="status" aria-live="polite">
          {notice && <p className="notice">{notice}</p>}
        </div>
        {tab === "profiles" ? (
          <div className="profile-layout">
            <form className="panel profile-form" onSubmit={addProfile}>
              <h2>Ny sökprofil</h2>
              <label>
                Profilnamn
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                  maxLength={50}
                  placeholder="Javautvecklare"
                />
              </label>
              <label>
                Sökfras
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  required
                  maxLength={250}
                  placeholder="java utvecklare stockholm"
                />
              </label>
              <button disabled={busy} className="primary">
                Spara profil
              </button>
            </form>
            <section className="panel profiles">
              <h2>Sparade sökprofiler</h2>
              {profiles.length === 0 && (
                <p className="muted">Du har inga sökprofiler ännu.</p>
              )}
              {profiles.map((profile) => (
                <article key={profile.id} className="profile-item">
                  <div>
                    <strong>{profile.name}</strong>
                    <p>{profile.keywords}</p>
                  </div>
                  <div className="actions">
                    <button
                      className="secondary"
                      onClick={() => useProfile(profile)}
                    >
                      Sök
                    </button>
                    <button
                      disabled={busy}
                      className="text-button danger"
                      onClick={() =>
                        action(async () => {
                          await api("/profiles/" + profile.id, {
                            method: "DELETE",
                          });
                          await refreshProfiles();
                        }, "Profil borttagen.")
                      }
                    >
                      Ta bort
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </div>
        ) : (
          <>
            <section
              className="panel search-panel"
              aria-label="Sökning och filter"
            >
              {tab === "search" && (
                <form onSubmit={submitSearch} className="search-form">
                  <label className="search-label">
                    Sökord
                    <input
                      placeholder="Yrke, kompetens eller arbetsgivare"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      maxLength={250}
                    />
                  </label>
                  <button className="primary" disabled={loading}>
                    {loading ? "Söker…" : "Sök jobb"}
                  </button>
                </form>
              )}
              <div className="filters">
                <label>
                  Ort
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    <option value="">Alla orter</option>
                    {cities.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Erfarenhet
                  <select value={exp} onChange={(e) => setExp(e.target.value)}>
                    <option value="any">Alla</option>
                    <option value="yes">Krävs</option>
                    <option value="no">Krävs inte</option>
                  </select>
                </label>
                {tab === "saved" && (
                  <label>
                    Status
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="any">Alla</option>
                      {Object.entries(statuses).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  className="text-button"
                  onClick={() => {
                    setCity("");
                    setExp("any");
                    setStatusFilter("any");
                  }}
                >
                  Rensa filter
                </button>
                <div className="view-switch">
                  <button
                    aria-pressed={view === "details"}
                    onClick={() => setView("details")}
                  >
                    Detaljer
                  </button>
                  <button
                    aria-pressed={view === "map"}
                    onClick={() => setView("map")}
                  >
                    Karta
                  </button>
                </div>
              </div>
            </section>
            <div className="results-meta">
              <span role="status">
                {loading && tab === "search" ? (
                  "Hämtar annonser…"
                ) : (
                  <>
                    <strong>{filtered.length}</strong>{" "}
                    {tab === "search" ? "visas på sidan" : "sparade annonser"}
                    {tab === "search" && (
                      <>
                        {" "}
                        · {total} träffar totalt
                        {committed && <> för ”{committed}”</>}
                      </>
                    )}
                  </>
                )}
              </span>
              {tab === "search" && (
                <span className="muted">
                  Filter gäller aktuell resultatsida
                </span>
              )}
              {tab === "saved" && (
                <button
                  className="secondary"
                  disabled={
                    busy || !mailSelection.some((id) => savedById.has(id))
                  }
                  onClick={mailSelected}
                >
                  Maila valda (
                  {mailSelection.filter((id) => savedById.has(id)).length})
                </button>
              )}
            </div>
            <div className="results-layout">
              <section
                aria-label="Jobbannonser"
                className="job-list"
                aria-busy={loading && tab === "search"}
              >
                {filtered.length === 0 && (
                  <div className="panel empty">
                    <h2>
                      {loading ? "Hämtar annonser" : "Inga annonser att visa"}
                    </h2>
                    <p>
                      {tab === "saved"
                        ? "Spara en annons via jobbsökningen eller ändra dina filter."
                        : "Prova ett annat sökord eller rensa filtren."}
                    </p>
                  </div>
                )}
                {filtered.map((job) => (
                  <article
                    className={
                      "job-card " + (selected?.id === job.id ? "selected" : "")
                    }
                    key={job.id}
                  >
                    {tab === "saved" && (
                      <label className="mail-checkbox">
                        <input
                          type="checkbox"
                          aria-label={
                            "Välj för e-postpåminnelse: " + job.headline
                          }
                          checked={mailSelection.includes(job.id)}
                          disabled={busy || !job.application_deadline}
                          onChange={(event) =>
                            setMailSelection((current) =>
                              event.target.checked
                                ? [...current, job.id]
                                : current.filter((id) => id !== job.id),
                            )
                          }
                        />
                      </label>
                    )}
                    <button
                      className="job-select"
                      aria-pressed={selected?.id === job.id}
                      onClick={() => selectJob(job.id)}
                    >
                      <span className="job-title">
                        {job.headline || "Jobbannons"}
                      </span>
                      <span>{job.employer?.name || "Arbetsgivare saknas"}</span>
                      <span className="job-meta">
                        {place(job)} · Sista dag{" "}
                        {date(job.application_deadline)}
                      </span>
                      {tab === "saved" && (
                        <span className="tag">
                          {statuses[savedById.get(job.id)?.status ?? "saved"]}
                        </span>
                      )}
                    </button>
                    <button
                      className={
                        "bookmark " +
                        (savedById.has(job.id) ? "bookmarked" : "")
                      }
                      aria-label={
                        (savedById.has(job.id)
                          ? "Ta bort sparad annons: "
                          : "Spara annons: ") + job.headline
                      }
                      aria-pressed={savedById.has(job.id)}
                      disabled={busy}
                      onClick={() => toggle(job)}
                    >
                      {savedById.has(job.id) ? "★" : "☆"}
                    </button>
                  </article>
                ))}
                {tab === "search" && total > 50 && (
                  <div className="pagination">
                    <button
                      disabled={offset === 0 || loading}
                      onClick={() =>
                        search(committed, Math.max(0, offset - 50))
                      }
                    >
                      Föregående
                    </button>
                    <span>Sida {offset / 50 + 1}</span>
                    <button
                      disabled={
                        offset + 50 >= total || offset >= 1900 || loading
                      }
                      onClick={() => search(committed, offset + 50)}
                    >
                      Nästa
                    </button>
                  </div>
                )}
              </section>
              {view === "map" ? (
                <JobMap jobs={filtered} onSelect={selectJob} />
              ) : (
                <section className="panel details" aria-label="Annonsdetaljer">
                  {selected ? (
                    <>
                      <div className="detail-top">
                        <div>
                          <span className="eyebrow">
                            {selected.employer?.name}
                          </span>
                          <h2>{selected.headline}</h2>
                          <p className="muted">
                            {place(selected)}{" "}
                            {selected.occupation?.label &&
                              " · " + selected.occupation.label}
                          </p>
                        </div>
                      </div>
                      <div className="actions detail-actions">
                        {externalUrl(selected.webpage_url) && (
                          <a
                            className="primary button"
                            href={externalUrl(selected.webpage_url)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Öppna annons ↗
                          </a>
                        )}
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => toggle(selected)}
                        >
                          {entry ? "★ Sparad – ta bort" : "☆ Spara annons"}
                        </button>
                      </div>
                      <div className="facts">
                        <div>
                          <span>Sista ansökningsdag</span>
                          <strong>{date(selected.application_deadline)}</strong>
                        </div>
                        <div>
                          <span>Erfarenhet</span>
                          <strong>
                            {selected.experience_required === true
                              ? "Krävs"
                              : selected.experience_required === false
                                ? "Krävs inte"
                                : "Ej angivet"}
                          </strong>
                        </div>
                        <div>
                          <span>Arbetsplats</span>
                          <strong>
                            {selected.employer?.workplace || place(selected)}
                          </strong>
                        </div>
                      </div>
                      {entry && (
                        <div className="saved-tools">
                          <label>
                            Ansökningsstatus
                            <select
                              value={entry.status}
                              onChange={(e) => {
                                const status = e.target.value;
                                action(async () => {
                                  await api(jobPath(selected.id), {
                                    method: "PATCH",
                                    body: { status },
                                  });
                                  await refreshSaved();
                                }, "Status uppdaterad.");
                              }}
                              disabled={busy}
                            >
                              {Object.entries(statuses).map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </label>
                          {selected.application_deadline && (
                            <div className="actions">
                              <a
                                className="secondary button"
                                href={
                                  "/api" + jobPath(selected.id) + "/calendar"
                                }
                              >
                                Kalenderfil (.ics)
                              </a>
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      "Skicka en påminnelse till serverns konfigurerade e-postadress?",
                                    )
                                  )
                                    action(
                                      () =>
                                        api(
                                          jobPath(selected.id) + "/reminder",
                                          { method: "POST" },
                                        ),
                                      "Påminnelsen har skickats.",
                                    );
                                }}
                              >
                                Maila påminnelse
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      <h3>Om jobbet</h3>
                      <div className="description">
                        {selected.description?.text ||
                          "Ingen beskrivning tillgänglig."}
                      </div>
                    </>
                  ) : (
                    <div className="empty">
                      <h2>Ingen annons vald</h2>
                      <p>Välj en annons i listan för att läsa mer.</p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </>
        )}
        <footer>JobFinder · Jobbdata från JobTech / Arbetsförmedlingen</footer>
      </main>
    </>
  );
}
