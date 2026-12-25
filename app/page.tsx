"use client";
import dynamic from "next/dynamic";
import { useState, useRef, useEffect } from "react";
import {
  BusFront,
  Map as Globe,
  ChartNoAxesColumn,
  UserRound,
  Plus,
  Star,
  Route,
  MapPin,
  Flame,
  Search,
  Repeat2,
  ChevronDown,
  ChevronUp,
  X,
  ArrowRight,
  Milestone,
} from "lucide-react";
import { Trip, fresh, today, km, color, keyOf, stop } from "./model";
import { useDiary } from "./store";
const MapView = dynamic(() => import("./map"), { ssr: false });
const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
function Rating({
  name,
  value = -1,
  onChange,
}: {
  name: string;
  value?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rating between">
      <span>{name}</span>
      <div className="row">
        <select
          aria-label={name}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
        >
          <option value={-1}>—</option>
          {Array.from({ length: 11 }, (_, i) => (
            <option key={i} value={i / 2}>
              {fmt(i / 2)}
            </option>
          ))}
        </select>
        <div className="row" style={{ gap: 0 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              type="button"
              key={i}
              aria-label={name + " " + i}
              onClick={(e) =>
                onChange(
                  i -
                    (e.clientX - e.currentTarget.getBoundingClientRect().left <
                    12
                      ? 0.5
                      : 0),
                )
              }
              style={{ opacity: value === i - 0.5 ? 0.6 : 1 }}
              className={i <= Math.ceil(value) ? "star" : ""}
            >
              <Star />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
export default function Home() {
  const { data, busy, uid, save, message, login, logout, local } = useDiary();
  const [tab, go] = useState(0),
    [layer, mode] = useState(0),
    [month, period] = useState(false),
    [only, filter] = useState(false),
    [expanded, expand] = useState(false),
    [q, query] = useState(""),
    [draft, edit] = useState<Trip>(),
    [drawing, draw] = useState(false),
    [selected, select] = useState<Trip>(),
    [auth, sign] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const modal = !!((draft && !drawing) || selected || auth);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  function close() {
    edit(undefined);
    select(undefined);
    sign(false);
    draw(false);
  }
  function navigate(i: number) {
    go(i);
    query("");
    expand(false);
    window.scrollTo(0, 0);
  }
  function start(t: Trip = fresh()) {
    close();
    edit(t);
  }
  const trips = [...data.trips].sort((a, b) =>
    (b.date + b.time).localeCompare(a.date + a.time),
  );
  const journeys = trips.filter((t) => t.kind !== 2);
  const stats = journeys.filter(
    (t) => !month || t.date.startsWith(today().slice(0, 7)),
  );
  const visible = stats.filter((t) =>
    [keyOf(t), t.from, t.to]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const unique = (arr: Trip[]) =>
    arr.filter((t, i) => arr.findIndex((x) => keyOf(x) === keyOf(t)) === i);
  const count = (t: Trip, arr = journeys) =>
    arr.filter((x) => keyOf(x) === keyOf(t)).length;
  const favorite = (t: Trip) => data.stars.includes(keyOf(t));
  function star(t: Trip) {
    const k = keyOf(t);
    void save({
      ...data,
      stars: favorite(t)
        ? data.stars.filter((s) => s !== k)
        : [...data.stars, k],
    });
  }
  function repeat(t: Trip) {
    start({
      ...fresh(),
      line: t.line,
      service: t.service,
      from: t.from,
      to: t.to,
      path: t.path,
      kind: t.kind === 1 ? 1 : 0,
    });
  }
  async function submit(t: Trip) {
    if (!t.line.trim()) return alert("Informe a linha.");
    if (
      t.kind === 2 &&
      trips.some((x) => x.id !== t.id && keyOf(x) === keyOf(t))
    )
      return alert("Essa linha já está na coleção.");
    const entry =
      t.kind === 2
        ? {
            ...fresh(),
            line: t.line,
            service: t.service,
            kind: 2,
            date: "",
            id: t.id,
          }
        : t;
    if (
      await save({
        ...data,
        trips: [entry, ...data.trips.filter((x) => x.id !== t.id)],
      })
    ) {
      close();
      query("");
      period(false);
      mode(0);
    }
  }
  const periodButton = (
    <button className="muted" id="period" onClick={() => period(!month)}>
      {month ? "Este mês" : "Todo o período"}
      <ChevronDown />
    </button>
  );
  const numbers = (
    <div className="numbers">
      {[
        stats.length,
        unique(month ? stats : trips).length,
        stats.reduce((s, t) => s + km(t), 0),
      ].map((x, i) => (
        <div key={i}>
          <strong>{fmt(x)}</strong>
          <small>
            {
              [<BusFront key="b" />, <Route key="r" />, <Milestone key="m" />][
                i
              ]
            }
            {["Viagens", "Linhas", "km aprox."][i]}
          </small>
        </div>
      ))}
    </div>
  );
  function rows(arr: Trip[], collection = false) {
    return arr.length ? (
      arr.map((t) => (
        <div className="row item" key={t.id}>
          <button
            className="badge"
            style={{ "--c": color(t) } as React.CSSProperties}
            onClick={() => select(t)}
          >
            {t.line}
          </button>
          <button className="grow" onClick={() => select(t)}>
            <b>
              {collection
                ? t.service
                : [t.from, t.to].filter(Boolean).join(" → ") || t.service}
            </b>
            <small>
              {collection
                ? count(t) + " viagens"
                : t.kind === 2
                  ? "Já peguei"
                  : (t.date
                      ? t.date.split("-").reverse().join("/")
                      : "Sem data") +
                    " " +
                    t.time}
            </small>
          </button>
          <button
            className={"icon " + (collection && favorite(t) ? "star" : "")}
            title={collection ? "Favoritar linha" : "Repetir viagem"}
            onClick={() => (collection ? star(t) : repeat(t))}
          >
            {collection ? <Star /> : <Repeat2 />}
          </button>
        </div>
      ))
    ) : (
      <p className="muted">
        {q ? "Nenhum resultado." : "Nenhum registro por aqui ainda."}
      </p>
    );
  }
  const ranking = unique(stats).sort(
    (a, b) => count(b, stats) - count(a, stats),
  );
  const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
    (s, i) => ({
      s,
      n: stats.filter(
        (t) => t.date && new Date(t.date + "T12:00").getDay() === i,
      ).length,
    }),
  );
  const existing = trips.some((t) => t.id === draft?.id);
  return (
    <>
      <header>
        <button className="logo" onClick={() => navigate(0)}>
          <BusFront />
          <span>
            Bus<em>Log</em>
          </span>
        </button>
        <nav>
          {[Globe, BusFront, ChartNoAxesColumn, UserRound].map((Icon, i) => (
            <button
              key={i}
              disabled={drawing}
              className={tab === i ? "on" : ""}
              onClick={() => navigate(i)}
            >
              <Icon />
              {["Mapa", "Linhas", "Estatísticas", "Perfil"][i]}
            </button>
          ))}
        </nav>
        <button
          className="primary"
          disabled={busy || drawing}
          onClick={() => start()}
        >
          <Plus />
          Registrar viagem
        </button>
      </header>
      {message && <div id="toast">{message}</div>}
      {!tab ? (
        <main>
          <MapView
            trips={visible}
            layer={layer}
            draft={drawing ? draft : undefined}
            add={(p) => edit((t) => t && { ...t, path: [...t.path, p] })}
            open={select}
          />
          {drawing && draft ? (
            <div className="panel pad draw">
              <h2>
                {draft.path.length
                  ? "Marque o próximo ponto"
                  : "Marque o embarque"}
              </h2>
              <p>
                Toque no mapa seguindo o percurso. O último ponto será o
                desembarque.
              </p>
              <div className="between">
                <button
                  onClick={() =>
                    edit({ ...draft, path: draft.path.slice(0, -1) })
                  }
                >
                  Desfazer
                </button>
                <button onClick={() => edit({ ...draft, path: [] })}>
                  Limpar
                </button>
                <button
                  className="primary"
                  disabled={draft.path.length === 1}
                  onClick={() => draw(false)}
                >
                  Voltar ({draft.path.length})
                </button>
              </div>
            </div>
          ) : (
            <>
              <aside>
                <div className="panel search">
                  <Search />
                  <input
                    placeholder="Buscar linha ou ponto"
                    value={q}
                    onChange={(e) => {
                      query(e.target.value);
                      expand(true);
                    }}
                  />
                </div>
                <div
                  className={"panel pad summary " + (expanded ? "open" : "")}
                >
                  <div className="between">
                    <button onClick={() => expand(!expanded)}>
                      <h2>Minhas viagens</h2>
                      <span className="mobile">
                        <ChevronUp />
                      </span>
                    </button>
                    {periodButton}
                  </div>
                  {numbers}
                  <div className="extra">
                    <div className="between recent">
                      <h3>Últimas viagens</h3>
                      <button className="accent" onClick={() => navigate(3)}>
                        Ver todas <ArrowRight />
                      </button>
                    </div>
                    {rows(visible.slice(0, 4))}
                    {!uid && (
                      <button
                        className="accent login"
                        onClick={() => sign(true)}
                      >
                        Entrar com Trilho SP
                      </button>
                    )}
                  </div>
                </div>
              </aside>
              <div className="panel tabs layers">
                {[Route, Flame, MapPin].map((Icon, i) => (
                  <button
                    key={i}
                    className={layer === i ? "on" : ""}
                    onClick={() => mode(i)}
                  >
                    <Icon />
                    {["Trajetos", "Calor", "Pontos"][i]}
                  </button>
                ))}
              </div>
            </>
          )}
        </main>
      ) : (
        <div className="page">
          <div className="eyebrow">BusLog · São Paulo</div>
          <div className="between">
            <h1>{["", "Minhas linhas", "Estatísticas", "Meu perfil"][tab]}</h1>
            {tab === 1 ? (
              <button
                className={only ? "star" : ""}
                onClick={() => filter(!only)}
              >
                <Star />
                Favoritas
              </button>
            ) : tab === 2 ? (
              periodButton
            ) : null}
          </div>
          {tab === 1 && (
            <div className="panel pad">
              <h2>Coleção</h2>
              {rows(
                unique(trips).filter((t) => !only || favorite(t)),
                true,
              )}
            </div>
          )}
          {tab === 2 && (
            <>
              <div className="panel pad">
                <h2>Visão geral</h2>
                {numbers}
                <p className="muted">
                  {stats.reduce((s, t) => s + Number(t.minutes), 0)} min
                  registrados · {stats.filter((t) => !t.path.length).length}{" "}
                  viagens sem percurso
                </p>
              </div>
              <div className="panel pad">
                <h2>Viagens por dia da semana</h2>
                <div className="chart">
                  {days.map(({ s, n }) => (
                    <div
                      key={s}
                      style={{
                        height:
                          (100 * n) / Math.max(1, ...days.map((d) => d.n)) +
                          "%",
                      }}
                    >
                      <small>
                        {s} · {n}
                      </small>
                    </div>
                  ))}
                </div>
              </div>
              <div className="panel pad">
                <h2>Mais utilizadas</h2>
                {!ranking.length && (
                  <p>Registre sua primeira viagem para começar.</p>
                )}
                {ranking.map((t) => (
                  <div key={t.id}>
                    <br />
                    <div className="between">
                      <button onClick={() => select(t)}>{keyOf(t)}</button>
                      {count(t, stats)} viagens
                    </div>
                    <div className="bar">
                      <div
                        style={{
                          background: color(t),
                          width:
                            (100 * count(t, stats)) / count(ranking[0], stats) +
                            "%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === 3 && (
            <>
              <div className="panel pad">
                <div className="between">
                  <h2>{uid ? "Conta Trilho SP" : "Neste navegador"}</h2>
                  <button
                    className="accent"
                    onClick={() => (uid ? logout() : sign(true))}
                  >
                    {uid ? "Sair" : "Entrar com Trilho SP"}
                  </button>
                </div>
                <p>
                  {uid
                    ? "Diário privado sincronizado ao salvar."
                    : "Seus dados estão salvos apenas neste dispositivo."}
                </p>
                {uid && !trips.length && local()?.trips.length ? (
                  <button
                    className="accent"
                    onClick={() => {
                      const value = local();
                      if (
                        value &&
                        confirm("Copiar os registros locais para sua conta?")
                      )
                        void save(value);
                    }}
                  >
                    Copiar diário local para a conta
                  </button>
                ) : null}
                <a
                  className="accent"
                  download="buslog.json"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(JSON.stringify(data))
                  }
                >
                  Baixar meus dados
                </a>
              </div>
              <div className="panel pad">
                <h2>Linhas favoritas</h2>
                {rows(unique(trips).filter(favorite), true)}
              </div>
              <div className="panel pad">
                <h2>Meu diário</h2>
                {rows(trips)}
              </div>
            </>
          )}
        </div>
      )}
      <dialog ref={dialog} onCancel={close}>
        <div className="between">
          <h2>
            {auth
              ? "Entrar com Trilho SP"
              : selected
                ? selected.line
                : existing
                  ? "Editar registro"
                  : "Registrar viagem"}
          </h2>
          <button aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </div>
        {auth && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void login(String(f.get("username")), String(f.get("password")));
            }}
          >
            <p>Use sua conta do Trilho SP. O diário local fica separado.</p>
            <label>
              Usuário
              <input
                className="field"
                name="username"
                required
                autoComplete="username"
              />
            </label>
            <label>
              Senha
              <input
                className="field"
                type="password"
                name="password"
                required
                autoComplete="current-password"
              />
            </label>
            <button className="primary">Entrar</button>
          </form>
        )}
        {draft && !drawing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(draft);
            }}
          >
            <div className="tabs">
              {["Completa", "Parcial", "Já peguei"].map((s, i) => (
                <button
                  type="button"
                  disabled={existing}
                  key={i}
                  className={draft.kind === i ? "on" : ""}
                  onClick={() =>
                    edit({ ...draft, kind: i, date: i === 0 ? today() : "" })
                  }
                >
                  {s}
                </button>
              ))}
            </div>
            <label>
              Linha
              <input
                className="field"
                required
                maxLength={45}
                value={draft.line}
                onChange={(e) => edit({ ...draft, line: e.target.value })}
              />
            </label>
            <label>
              Serviço
              <select
                className="field"
                value={draft.service}
                onChange={(e) => edit({ ...draft, service: e.target.value })}
              >
                {[
                  "Municipal",
                  "Metropolitano",
                  "Intermunicipal",
                  "Interestadual",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {draft.kind !== 2 && (
              <>
                <button
                  type="button"
                  className="accent"
                  onClick={() => {
                    navigate(0);
                    draw(true);
                  }}
                >
                  <MapPin />
                  {draft.path.length
                    ? "Ajustar percurso · " + fmt(km(draft)) + " km"
                    : "Marcar percurso no mapa"}
                </button>
                {(
                  [
                    ["from", "Embarque", "text"],
                    ["to", "Desembarque", "text"],
                    ["date", "Data", "date"],
                    ["time", "Hora", "time"],
                    ["minutes", "Duração (min)", "number"],
                    ["reason", "Motivo da viagem", "text"],
                    ["company", "Companhia", "text"],
                  ] as const
                ).map(([k, n, type]) => (
                  <label key={k}>
                    {n}
                    <input
                      type={type}
                      className="field"
                      min={type === "number" ? 1 : undefined}
                      max={type === "date" ? today() : undefined}
                      value={draft[k]}
                      placeholder="Opcional"
                      required={
                        !draft.kind &&
                        (k === "date" ||
                          (!draft.path.length && (k === "from" || k === "to")))
                      }
                      onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                    />
                  </label>
                ))}
                <Rating
                  name="Viagem"
                  value={draft.rating}
                  onChange={(rating) => edit({ ...draft, rating })}
                />
              </>
            )}
            <small>
              {uid ? "Salvar na minha conta" : "Salvar neste navegador"}
            </small>
            <button className="primary" disabled={busy}>
              {draft.kind === 2 ? "Adicionar à coleção" : "Salvar viagem"}
            </button>
          </form>
        )}
        {selected && (
          <section>
            <h3>{selected.service}</h3>
            <p>{[selected.from, selected.to].filter(Boolean).join(" → ")}</p>
            <p>
              {[
                selected.date.split("-").reverse().join("/"),
                selected.time,
                selected.reason,
                selected.company,
                selected.minutes && selected.minutes + " min",
                selected.path.length > 0 && fmt(km(selected)) + " km aprox.",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <Rating
              name="Linha"
              value={data.ratings[keyOf(selected)]}
              onChange={(v) =>
                void save({
                  ...data,
                  ratings: { ...data.ratings, [keyOf(selected)]: v },
                })
              }
            />
            {selected.kind !== 2 && (
              <>
                <Rating
                  name="Viagem"
                  value={selected.rating}
                  onChange={(rating) => {
                    const t = { ...selected, rating };
                    submitRating(t);
                  }}
                />
                {[false, true].map((end) => {
                  const k = stop(selected, end);
                  return selected.path.length ||
                    (end ? selected.to : selected.from) ? (
                    <Rating
                      key={String(end)}
                      name={end ? "Desembarque" : "Embarque"}
                      value={data.ratings[k]}
                      onChange={(v) =>
                        void save({
                          ...data,
                          ratings: { ...data.ratings, [k]: v },
                        })
                      }
                    />
                  ) : null;
                })}
              </>
            )}
            <div className="between">
              <button
                className={favorite(selected) ? "star" : ""}
                onClick={() => star(selected)}
              >
                <Star />
                Favorita
              </button>
              <button className="accent" onClick={() => start(selected)}>
                Editar
              </button>
              <button
                onClick={async () => {
                  if (
                    confirm("Excluir este registro?") &&
                    (await save({
                      ...data,
                      trips: trips.filter((t) => t.id !== selected.id),
                    }))
                  )
                    close();
                }}
              >
                Excluir
              </button>
            </div>
            <button className="primary" onClick={() => repeat(selected)}>
              <Repeat2 />
              {selected.kind === 2 ? "Registrar viagem" : "Repetir viagem"}
            </button>
          </section>
        )}
      </dialog>
    </>
  );
  async function submitRating(t: Trip) {
    if (
      await save({ ...data, trips: trips.map((x) => (x.id === t.id ? t : x)) })
    )
      select(t);
  }
}
