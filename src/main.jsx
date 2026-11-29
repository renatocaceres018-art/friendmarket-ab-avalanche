import React, { useState, useEffect, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { Contract, isAddress, getAddress } from "ethers";
import {
  Search,
  Plus,
  Wallet,
  X,
  Check,
  ExternalLink,
  Copy,
  Users,
  ShieldCheck,
  Clock,
  SlidersHorizontal,
  ArrowUpRight,
  BarChart3,
  Trophy,
  GraduationCap,
  Globe2,
  Tv,
  Layers,
  Activity,
  Settings,
  RefreshCw,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Coins,
  LogOut,
  Flag,
  Download,
  Link as LinkIcon,
  Menu,
} from "lucide-react";
import {
  PROJECT_CONTRACT,
  assertWalletSession,
  EXPLORER,
  CATEGORIES,
  artifact,
  readonlyProvider,
  connectWallet,
  verifyContract,
  deployContract,
  readSnapshot,
  readMarket,
  distribution,
  friendlyError,
  makeShareLink,
} from "./chain.mjs";
import { WALLETS, discoverWallets, watchWallet } from "./wallets.mjs";
import { demoMarkets } from "./demo.mjs";
import "./styles.css";
const provider = readonlyProvider();
const fmt = (n) => BigInt(n || 0).toLocaleString("es-CL");
const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
const same = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
const date = (t) =>
  new Date(t * 1000).toLocaleString("es-CL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const localDate = () => {
  const d = new Date(Date.now() + 5 * 60000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
const safeGet = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const safeSet = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const initialAddress = () =>
  new URLSearchParams(location.search).get("contract") ||
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  safeGet("fm.contract") ||
  PROJECT_CONTRACT;
const symbols = [Trophy, Globe2, GraduationCap, Tv, Users];
function Logo() {
  return (
    <a
      className="brand"
      href={location.pathname}
      aria-label="FriendMarket inicio"
    >
      <span className="logo">
        <i />
        <i />
        <i />
      </span>
      friend<span>market</span>
      <small>BETA</small>
    </a>
  );
}
function App() {
  const [address, setAddress] = useState(initialAddress),
    [account, setAccount] = useState(""),
    [wallet, setWallet] = useState(null),
    [connecting, setConnecting] = useState(false),
    [contract, setContract] = useState(null),
    [snapshot, setSnapshot] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(null),
    [modal, setModal] = useState(null),
    [tab, setTab] = useState("markets"),
    [category, setCategory] = useState(-1),
    [search, setSearch] = useState(""),
    [stateFilter, setStateFilter] = useState("all"),
    [page, setPage] = useState(0),
    [historyPage, setHistoryPage] = useState(0),
    [tick, setTick] = useState(Date.now()),
    [txs, setTxs] = useState([]),
    [menu, setMenu] = useState(false);
  const walletDiscovery = useRef(null);
  useEffect(() => {
    const discovery = discoverWallets(window);
    walletDiscovery.current = discovery;
    return () => discovery.stop();
  }, []);
  const generation = useRef(0),
    autoOpen = useRef(false),
    connectInProgress = useRef(false),
    busyRef = useRef(false);
  const isDemo = !address;
  const selectedId =
    modal?.type === "market" && !modal.market.demo ? modal.market.id : null;
  useEffect(() => {
    if (!selectedId || !contract) return;
    let cancelled = false;
    const update = async () => {
      try {
        const b = await provider.getBlock("latest");
        const m = await readMarket(
          contract,
          selectedId,
          account,
          b.number,
          b.timestamp,
        );
        if (!cancelled)
          setModal((prev) =>
            prev?.type === "market" && prev.market.id === selectedId
              ? { ...prev, market: m }
              : prev,
          );
      } catch {}
    };
    update();
    const id = setInterval(update, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [selectedId, contract, account]);
  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const refresh = useCallback(async () => {
    if (!address) {
      setSnapshot(null);
      setContract(null);
      return;
    }
    const gen = ++generation.current;
    setLoading(true);
    try {
      const c = await verifyContract(provider, address);
      const s = await readSnapshot(c, provider, account, { page, historyPage });
      if (gen !== generation.current) return;
      setContract(c);
      setSnapshot({ ...s, readAt: Date.now() });
      setError("");
      if (!autoOpen.current) {
        const id = Number(new URLSearchParams(location.search).get("market"));
        autoOpen.current = true;
        if (Number.isSafeInteger(id) && id > 0) {
          const m = await readMarket(c, id, account, s.block, s.now);
          if (gen === generation.current)
            setModal({ type: "market", market: m });
        }
      }
    } catch (e) {
      if (gen === generation.current) {
        setError(friendlyError(e));
        setContract(null);
        setSnapshot(null);
      }
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, [address, account, page, historyPage]);
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15000);
    return () => {
      generation.current++;
      clearInterval(id);
    };
  }, [refresh]);
  useEffect(() => {
    try {
      setTxs(JSON.parse(safeGet("fm.txs." + address) || "[]"));
    } catch {
      setTxs([]);
    }
  }, [address]);
  useEffect(() => {
    const eth = wallet?.eip1193;
    if (!eth) return;
    const changed = () => {
      if (connectInProgress.current) return;
      generation.current++;
      setWallet(null);
      setAccount("");
      setSnapshot(null);
      setModal(null);
      setNotice({
        type: "info",
        text: "La cuenta o red cambió. Conecta nuevamente para usar esa wallet.",
      });
    };
    return watchWallet(eth, changed);
  }, [wallet]);
  const showError = (e) => setNotice({ type: "error", text: friendlyError(e) });
  function connect() {
    if (busyRef.current || connectInProgress.current) return;
    walletDiscovery.current?.request();
    setModal((previous) => ({ type: "chooseWallet", returnTo: previous }));
  }
  async function connectSelected(choice) {
    if (busyRef.current || connectInProgress.current) return;
    connectInProgress.current = true;
    setConnecting(true);
    try {
      const selected = walletDiscovery.current?.get(choice.id);
      const w = await connectWallet(selected);
      await assertWalletSession(w);
      setWallet({ ...w, name: choice.name });
      setAccount(w.account);
      setNotice({ type: "success", text: choice.name + " conectada a Avalanche Fuji." });
      setModal((previous) => previous?.type === "chooseWallet"
        ? previous.returnTo || (!address ? { type: "setup" } : null) : previous);
    } catch (e) {
      showError(e);
    } finally {
      connectInProgress.current = false;
      setConnecting(false);
    }
  }
  function disconnect() {
    setWallet(null);
    setAccount("");
    setSnapshot(null);
    setNotice({ type: "info", text: "Wallet desconectada de la aplicación." });
  }
  function rememberTx(t) {
    setTxs((prev) => {
      const next = [t, ...prev].slice(0, 50);
      safeSet("fm.txs." + address, JSON.stringify(next));
      return next;
    });
  }
  async function write(label, fn) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!wallet) throw Error("Conecta tu wallet para continuar.");
      await assertWalletSession(wallet);
      setNotice({ type: "pending", text: "Confirma en " + wallet.name + ": " + label });
      const tx = await fn();
      setNotice({
        type: "pending",
        text: "Transacción enviada. Esperando confirmación…",
        hash: tx.hash,
      });
      let receipt;
      try {
        receipt = await tx.wait();
      } catch (e) {
        if (e.code === "TRANSACTION_REPLACED" && !e.cancelled)
          receipt = e.receipt;
        else throw e;
      }
      if (!receipt || receipt.status !== 1)
        throw Error("La transacción no se confirmó correctamente.");
      rememberTx({
        label,
        hash: receipt.hash,
        account,
        time: new Date().toISOString(),
      });
      setNotice({
        type: "success",
        text: label + " · Confirmada en Fuji.",
        hash: receipt.hash,
      });
      await refresh();
      return receipt;
    } catch (e) {
      showError(e);
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const signerContract = () => {
    if (!wallet || !contract)
      throw Error("Conecta tu wallet y configura el contrato.");
    return contract.connect(wallet.signer);
  };
  async function adopt(a) {
    if (!isAddress(a.trim()))
      throw Error(
        "Ingresa una dirección válida de contrato: 0x seguida de 40 caracteres hexadecimales.",
      );
    const normalized = getAddress(a.trim());
    await verifyContract(provider, normalized);
    safeSet("fm.contract", normalized);
    const u = new URL(location.href);
    u.searchParams.set("contract", normalized);
    u.searchParams.delete("market");
    window.history.replaceState({}, "", u);
    autoOpen.current = true;
    setPage(0);
    setAddress(normalized);
    setModal(null);
    setNotice({
      type: "success",
      text: "Contrato verificado. Los datos se leen directamente desde Fuji.",
    });
  }
  async function deploy() {
    if (!wallet) {
      await connect();
      return;
    }
    let deployed;
    const receipt = await write("Desplegar FriendMarket", async () => {
      deployed = await deployContract(wallet.signer);
      return deployed.deploymentTransaction();
    });
    if (receipt) {
      const a = await deployed.getAddress();
      const evidence = {
        network: "Avalanche Fuji",
        chainId: 43113,
        contract: a,
        deploymentTx: receipt.hash,
        block: receipt.blockNumber,
        compiler: artifact.compiler,
        runtimeHash: artifact.runtimeHash,
        explorer: EXPLORER + "/tx/" + receipt.hash,
      };
      safeSet("fm.deployment." + a, JSON.stringify(evidence));
      await adopt(a);
      download("FriendMarket_despliegue_Fuji.json", evidence);
    }
  }
  function download(name, data) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function share(id) {
    const url = makeShareLink(location.href, address, id);
    try {
      await navigator.clipboard.writeText(url);
      setNotice({
        type: "success",
        text: "Enlace copiado. Solo las wallets invitadas pueden participar.",
      });
    } catch {
      setModal({ type: "link", url });
    }
  }
  async function openMarket(m) {
    setModal({ type: "market", market: m });
  }
  const now = snapshot
    ? snapshot.now + Math.floor((tick - snapshot.readAt) / 1000)
    : Math.floor(tick / 1000);
  const markets = (isDemo ? demoMarkets : snapshot?.markets || []).filter(
    (m) =>
      (category === -1 || m.category === category) &&
      m.question.toLowerCase().includes(search.toLowerCase()) &&
      (stateFilter === "all" ||
        (stateFilter === "open" &&
          m.state === 0 &&
          (!m.closesAt || now < m.closesAt)) ||
        (stateFilter === "resolved" && m.state === 1) ||
        (stateFilter === "mine" && m.invited)),
  );
  const totalShown = (snapshot?.markets || []).reduce(
    (n, m) => n + BigInt(m.yesPool) + BigInt(m.noPool),
    0n,
  );
  const canAct = !!wallet && !!contract && !busy;
  const status = (m) =>
    m.demo
      ? "Ejemplo"
      : m.state === 2
        ? "Cancelado"
        : m.state === 1
          ? "Resuelto"
          : now >= m.closesAt
            ? "Por resolver"
            : "Abierto";
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Logo />
          <div className="search-wrap">
            <Search size={18} />
            <input
              aria-label="Buscar mercados"
              placeholder="Busca una pregunta, encuentra tu grupo"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTab("markets");
              }}
            />
            <kbd>⌕</kbd>
          </div>
          <div className="header-actions">
            <span className="network">
              <span />
              Fuji Testnet
            </span>
            {account ? (
              <button
                className="wallet-btn"
                onClick={() => setModal({ type: "wallet" })}
              >
                <Wallet size={17} />
                {short(account)}
              </button>
            ) : (
              <button className="primary" onClick={connect} disabled={busy}>
                <Wallet size={17} />
                Conectar wallet
              </button>
            )}
            <button
              className="icon-btn mobile-menu"
              aria-label="Abrir menú"
              onClick={() => setMenu(!menu)}
            >
              <Menu />
            </button>
          </div>
        </div>
        <div className="nav-inner">
          <nav>
            <button
              className={tab === "markets" ? "active" : ""}
              onClick={() => setTab("markets")}
            >
              Explorar mercados
            </button>
            <button
              className={tab === "history" ? "active" : ""}
              onClick={() => setTab("history")}
            >
              Mi actividad
            </button>
            <button
              className={tab === "guide" ? "active" : ""}
              onClick={() => setTab("guide")}
            >
              Cómo funciona
            </button>
          </nav>
          <button
            className="text-btn setup-link"
            onClick={() => setModal({ type: "setup" })}
          >
            <Settings size={15} />
            Configurar Fuji
          </button>
        </div>
      </header>
      <main className="layout">
        <aside className={"sidebar " + (menu ? "mobile-open" : "")}>
          <div className="sidebar-heading">TU ESPACIO</div>
          <button
            className={
              tab === "markets" && category === -1
                ? "side-item selected"
                : "side-item"
            }
            onClick={() => {
              setTab("markets");
              setCategory(-1);
              setMenu(false);
            }}
          >
            <Layers size={18} />
            Todos los mercados
            <span>{isDemo ? "6" : (snapshot?.count ?? "—")}</span>
          </button>
          <button
            className={tab === "history" ? "side-item selected" : "side-item"}
            onClick={() => {
              setTab("history");
              setMenu(false);
            }}
          >
            <Activity size={18} />
            Mis participaciones
          </button>
          <div className="sidebar-heading cat-heading">CATEGORÍAS</div>
          {CATEGORIES.map((c, i) => {
            const Icon = symbols[i];
            return (
              <button
                key={c}
                className={
                  "side-item " +
                  (category === i && tab === "markets" ? "selected" : "")
                }
                onClick={() => {
                  setCategory(i);
                  setTab("markets");
                  setMenu(false);
                }}
              >
                <Icon size={18} />
                {c}
              </button>
            );
          })}
          <div className="sidebar-note">
            <ShieldCheck size={24} />
            <b>Las reglas, a la vista.</b>
            <p>
              Cada aporte queda registrado. Cada premio sigue las mismas reglas.
            </p>
            <button className="text-btn" onClick={() => setTab("guide")}>
              Conoce FriendMarket <BookOpen size={14} />
            </button>
          </div>
          <div className="side-footer">
            Hecho para compartir ideas.
            <br />
            Universidad de Chile · 2026
          </div>
        </aside>
        <section className="content">
          {tab === "markets" && (
            <>
              <div className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <span className="tiny-logo">f</span>PREDICCIONES ENTRE
                    AMIGOS
                  </div>
                  <h1>
                    Tu intuición.
                    <br />
                    <span>La conversación de todos.</span>
                  </h1>
                  <p>
                    Una pregunta, dos opciones y tu grupo.
                    <br />
                    Pon a prueba tus ideas con créditos ficticios.
                  </p>
                  <button
                    className="primary"
                    onClick={() =>
                      setModal({ type: address ? "create" : "setup" })
                    }
                  >
                    <Plus size={18} />
                    Crear un mercado
                  </button>
                  <span className="hero-footnote">
                    Sin dinero real. Con reglas compartidas.
                  </span>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit1" />
                  <div className="orbit orbit2" />
                  <div className="art-dots">✦</div>
                  <div className="float-chip yes-chip">
                    SÍ <span>+</span>
                  </div>
                  <div className="float-card">
                    <div className="avatar-stack">
                      <b>R</b>
                      <b>M</b>
                      <b>C</b>
                      <span>Tu grupo</span>
                    </div>
                    <h3>¿Y si tenías razón?</h3>
                    <div className="art-bar">
                      <i />
                      <i />
                    </div>
                    <div className="art-options">
                      <span>Creo que sí</span>
                      <span>Yo digo que no</span>
                    </div>
                  </div>
                  <div className="float-chip no-chip">
                    NO <span>−</span>
                  </div>
                  <span className="art-star">✳</span>
                </div>
              </div>
              <div className="mode-strip">
                <span className={"mode-icon " + (isDemo ? "sample" : "")}>
                  <Globe2 size={17} />
                </span>
                <p>
                  {isDemo ? (
                    <>
                      <b>Estás explorando ejemplos.</b> Configura un contrato
                      para ver y crear mercados reales en Fuji.
                    </>
                  ) : (
                    <>
                      <b>Registro en Avalanche Fuji.</b>{" "}
                      {snapshot
                        ? `Datos del bloque ${fmt(snapshot.block)}.`
                        : "Conectando con la red…"}
                    </>
                  )}
                </p>
                <button
                  className="text-btn"
                  onClick={() =>
                    isDemo ? setModal({ type: "setup" }) : refresh()
                  }
                >
                  {isDemo ? (
                    "Activar Fuji"
                  ) : (
                    <>
                      <RefreshCw size={14} className={loading ? "spin" : ""} />
                      Actualizar
                    </>
                  )}
                </button>
              </div>
              <div className="section-top">
                <div>
                  <h2>
                    {category < 0
                      ? "Explora las predicciones"
                      : CATEGORIES[category]}
                  </h2>
                  <p>
                    {isDemo
                      ? "Así se verán los mercados de tu grupo."
                      : "Participa con tu wallet invitada y sigue cada resultado."}
                  </p>
                </div>
                <div className="sort">
                  <SlidersHorizontal size={15} />
                  <select
                    aria-label="Estado de mercados"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                  >
                    <option value="all">Todos los estados</option>
                    <option value="open">Abiertos</option>
                    <option value="resolved">Resueltos</option>
                    {!isDemo && <option value="mine">Mis invitaciones</option>}
                  </select>
                </div>
              </div>
              <div className="filter-row">
                <button
                  className={category === -1 ? "active" : ""}
                  onClick={() => setCategory(-1)}
                >
                  Todos
                </button>
                {CATEGORIES.map((x, i) => (
                  <button
                    key={x}
                    className={category === i ? "active" : ""}
                    onClick={() => setCategory(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {error && (
                <div className="error-box" role="alert">
                  <AlertCircle />
                  <div>
                    <b>No se pudo leer el contrato</b>
                    <p>{error}</p>
                    <button
                      className="text-btn"
                      onClick={() => setModal({ type: "setup" })}
                    >
                      Revisar configuración
                    </button>
                  </div>
                </div>
              )}
              <div className="market-grid">
                {markets.map((m) => {
                  const d = distribution(m),
                    Icon = symbols[m.category];
                  return (
                    <article className="market-card" key={m.id}>
                      <div className="card-top">
                        <div className={"market-icon color-" + m.category}>
                          <Icon size={23} />
                        </div>
                        <span
                          className={
                            "badge " + (m.demo ? "" : "state-" + m.state)
                          }
                        >
                          {status(m)}
                        </span>
                      </div>
                      <button
                        className="card-title"
                        onClick={() => openMarket(m)}
                      >
                        {m.question}
                      </button>
                      <div className="card-sub">
                        {m.demo
                          ? m.label
                          : `Mercado #${m.id} · ${CATEGORIES[m.category]}`}
                      </div>
                      <div className="percent-row">
                        <span className="yes-text">
                          <strong>
                            {d.yes === null ? "—" : Math.round(d.yes) + "%"}
                          </strong>{" "}
                          Sí
                        </span>
                        <span className="no-text">
                          No{" "}
                          <strong>
                            {d.no === null
                              ? "—"
                              : 100 - Math.round(d.yes) + "%"}
                          </strong>
                        </span>
                      </div>
                      <div
                        className="pool-bar"
                        aria-label={`Distribución de créditos: Sí ${d.yes ?? 0}%, No ${d.no ?? 0}%`}
                      >
                        <i style={{ width: (d.yes ?? 50) + "%" }} />
                        <i
                          style={{
                            width: (d.no === null ? 50 : 100 - d.yes) + "%",
                          }}
                        />
                      </div>
                      <div className="pool-caption">
                        Porcentaje de créditos · no es probabilidad
                      </div>
                      <div className="choice-row">
                        <button
                          className="choice-yes"
                          onClick={() =>
                            setModal({ type: "market", market: m, side: true })
                          }
                        >
                          Sí
                        </button>
                        <button
                          className="choice-no"
                          onClick={() =>
                            setModal({ type: "market", market: m, side: false })
                          }
                        >
                          No
                        </button>
                      </div>
                      <div className="card-footer">
                        <span>
                          <Coins size={14} />
                          {fmt(d.total)} créditos
                        </span>
                        <span>
                          <Clock size={13} />
                          {m.demo ? "Vista de ejemplo" : date(m.closesAt)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
              {!markets.length && !error && (
                <div className="empty">
                  <Layers size={32} />
                  <h3>
                    {loading
                      ? "Leyendo Avalanche Fuji…"
                      : "No hay mercados para mostrar"}
                  </h3>
                  <p>
                    {snapshot?.count
                      ? "Prueba otra categoría, página o búsqueda."
                      : "Crea el primer mercado e invita a tus amigos."}
                  </p>
                  <button
                    className="primary"
                    onClick={() =>
                      setModal({ type: address ? "create" : "setup" })
                    }
                  >
                    <Plus size={17} />
                    Crear mercado
                  </button>
                </div>
              )}
              {!isDemo && snapshot?.count > 12 && (
                <div className="pagination">
                  <button
                    onClick={() => setPage((p) => p - 1)}
                    disabled={!page}
                  >
                    <ChevronLeft />
                    Anterior
                  </button>
                  <span>
                    Página {page + 1} de {Math.ceil(snapshot.count / 12)}
                  </span>
                  <button
                    disabled={(page + 1) * 12 >= snapshot.count}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Siguiente
                    <ChevronRight />
                  </button>
                </div>
              )}
              {!isDemo && snapshot?.count > 12 && (
                <p className="muted">
                  La búsqueda y categorías filtran los 12 mercados de esta
                  página.
                </p>
              )}
              <div className="bottom-banner">
                <ShieldCheck size={22} />
                <div>
                  <b>Un acuerdo que todos pueden verificar.</b>
                  <p>
                    El árbitro confirma el resultado. El contrato calcula los
                    créditos.
                  </p>
                </div>
                <button className="text-btn" onClick={() => setTab("guide")}>
                  Ver las reglas
                </button>
              </div>
            </>
          )}
          {tab === "history" && (
            <>
              <div className="section-top">
                <div>
                  <div className="eyebrow">TU WALLET, TU REGISTRO</div>
                  <h1>Mi actividad</h1>
                  <p>Participaciones y créditos leídos desde el contrato.</p>
                </div>
                <button
                  className="icon-btn"
                  aria-label="Actualizar actividad"
                  onClick={refresh}
                >
                  <RefreshCw />
                </button>
              </div>
              <div className="balance-panel">
                <div>
                  <span>Saldo disponible</span>
                  <h2>
                    {account && snapshot ? fmt(snapshot.balance) : "—"}{" "}
                    <small>créditos</small>
                  </h2>
                  <p>Ficticios, no transferibles ni canjeables.</p>
                </div>
                <button
                  className="primary"
                  disabled={!canAct || snapshot?.registered}
                  onClick={() =>
                    write("Obtener 1.000 créditos", () =>
                      signerContract().register(),
                    )
                  }
                >
                  <Coins size={17} />
                  {snapshot?.registered
                    ? "Créditos iniciales recibidos"
                    : "Obtener 1.000 créditos"}
                </button>
              </div>
              {!account ? (
                <div className="empty">
                  <Wallet size={32} />
                  <h3>Conecta tu wallet</h3>
                  <p>Tu historial está asociado a tu dirección pública.</p>
                  <button className="primary" onClick={connect}>
                    Conectar wallet
                  </button>
                </div>
              ) : !snapshot?.history.length ? (
                <div className="empty">
                  <Activity size={30} />
                  <h3>Aún no tienes participaciones</h3>
                  <p>Abre un mercado al que te hayan invitado.</p>
                </div>
              ) : (
                <div className="history-list">
                  {snapshot.history.map((m) => (
                    <button
                      key={m.id}
                      className="history-row"
                      onClick={() => openMarket(m)}
                    >
                      <span
                        className={
                          "position-label " +
                          (m.position.yes ? "yes-text" : "no-text")
                        }
                      >
                        {m.position.yes ? "SÍ" : "NO"}
                      </span>
                      <span>
                        <b>{m.question}</b>
                        <small>
                          {fmt(m.position.amount)} créditos · {status(m)}
                        </small>
                      </span>
                      <span className="history-result">
                        {m.position.claimed
                          ? "Cobrado"
                          : BigInt(m.claimable) > 0n
                            ? `${fmt(m.claimable)} por cobrar`
                            : "Ver detalle"}
                        <ChevronRight size={16} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {snapshot?.historyCount > 12 && (
                <div className="pagination">
                  <button
                    disabled={!historyPage}
                    onClick={() => setHistoryPage((x) => x - 1)}
                  >
                    Anterior
                  </button>
                  <span>Página {historyPage + 1}</span>
                  <button
                    disabled={(historyPage + 1) * 12 >= snapshot.historyCount}
                    onClick={() => setHistoryPage((x) => x + 1)}
                  >
                    Siguiente
                  </button>
                </div>
              )}
              <h2 className="subheading">Transacciones en este navegador</h2>
              <p className="muted">
                Comprobantes confirmados guardados localmente. Las
                participaciones de arriba se recuperan de la cadena.
              </p>
              {txs
                .filter((t) => same(t.account, account))
                .map((t) => (
                  <a
                    key={t.hash}
                    className="tx-row"
                    href={EXPLORER + "/tx/" + t.hash}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <CheckCircle2 size={18} />
                    <span>
                      {t.label}
                      <small>{short(t.hash)}</small>
                    </span>
                    <ExternalLink size={16} />
                  </a>
                ))}
            </>
          )}
          {tab === "guide" && <Guide />}
          <footer className="main-footer">
            <span>FriendMarket © 2026 · Proyecto académico</span>
            <span>Créditos ficticios · Avalanche Fuji</span>
            <button
              className="text-btn"
              onClick={() => setModal({ type: "setup" })}
            >
              Configuración
            </button>
          </footer>
        </section>
      </main>
      {notice && (
        <div
          className={"toast " + notice.type}
          role={notice.type === "error" ? "alert" : "status"}
        >
          {notice.type === "pending" ? (
            <LoaderCircle className="spin" size={21} />
          ) : notice.type === "error" ? (
            <AlertCircle size={21} />
          ) : (
            <CheckCircle2 size={21} />
          )}
          <div>
            {notice.text}
            {notice.hash && (
              <a
                href={EXPLORER + "/tx/" + notice.hash}
                target="_blank"
                rel="noreferrer"
              >
                Ver transacción <ExternalLink size={12} />
              </a>
            )}
          </div>
          <button
            className="icon-btn"
            aria-label="Cerrar aviso"
            onClick={() => setNotice(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}
      {modal && (
        <Modal
          key={modal.type}
          title={
            modal.type === "market"
              ? "Detalle del mercado"
              : modal.type === "create"
                ? "Crea una nueva predicción"
                : modal.type === "setup"
                  ? "Tu espacio en Avalanche Fuji"
                  : modal.type === "wallet"
                    ? "Tu wallet"
                    : modal.type === "chooseWallet"
                      ? "Elige tu billetera"
                      : "Enlace para compartir"
          }
          close={() => !busy && !connecting && setModal(modal.type === "chooseWallet" ? modal.returnTo : null)}
        >
          {modal.type === "chooseWallet" && (
            <div className="form-stack">
              <p>Conecta una extensión para usar Avalanche Fuji. Elige la cuenta de prueba que ya utilizabas para conservar tus créditos y participaciones.</p>
              {WALLETS.map((choice) => (
                <button key={choice.id} className="secondary full" disabled={connecting}
                  onClick={() => connectSelected(choice)}>
                  <Wallet size={18} />
                  {connecting ? "Revisa tu billetera…" : choice.name}
                </button>
              ))}
              <p className="muted">Si acabas de instalar una extensión, recarga esta página. En Core, activa Testnet Mode.</p>
              <div className="info-box"><ShieldCheck size={19} /><p>Las aprobaciones ocurren en tu billetera. No ingreses claves ni frases de recuperación en FriendMarket y mantén sus protecciones activadas.</p></div>
              <p className="muted">Instalación oficial: {WALLETS.map((choice, i) => (
                <React.Fragment key={choice.id}>{i > 0 && " · "}<a href={choice.url} target="_blank" rel="noreferrer">{choice.name}</a></React.Fragment>
              ))}</p>
            </div>
          )}
          {modal.type === "setup" && (
            <Setup
              address={address}
              account={account}
              busy={busy}
              adopt={adopt}
              deploy={deploy}
              connect={connect}
              onError={showError}
            />
          )}
          {modal.type === "create" && (
            <Create
              account={account}
              ready={canAct && snapshot?.registered}
              busy={busy}
              register={() =>
                write("Obtener 1.000 créditos", () =>
                  signerContract().register(),
                )
              }
              canRegister={canAct && !snapshot?.registered}
              connect={connect}
              submit={async (values) => {
                const receipt = await write("Crear mercado", () =>
                  signerContract().createMarket(...values),
                );
                if (receipt) {
                  const log = receipt.logs
                    .map((l) => {
                      try {
                        return contract.interface.parseLog(l);
                      } catch {
                        return null;
                      }
                    })
                    .find((l) => l?.name === "MarketCreated");
                  setPage(0);
                  if (log) {
                    const b = await provider.getBlock(receipt.blockNumber);
                    const m = await readMarket(
                      contract,
                      log.args.id,
                      account,
                      b.number,
                      b.timestamp,
                    );
                    setModal({ type: "market", market: m });
                  } else setModal(null);
                }
              }}
            />
          )}
          {modal.type === "market" && (
            <MarketDetail
              key={modal.market.id}
              market={modal.market}
              initialSide={modal.side}
              now={now}
              account={account}
              busy={busy}
              canAct={canAct}
              registered={snapshot?.registered}
              balance={snapshot?.balance || "0"}
              share={share}
              contract={contract}
              write={write}
              signerContract={signerContract}
              connect={connect}
              activate={() => setModal({ type: "setup" })}
              refreshDetail={async (id) => {
                const b = await provider.getBlock("latest");
                const m = await readMarket(
                  contract,
                  id,
                  account,
                  b.number,
                  b.timestamp,
                );
                setModal((prev) =>
                  prev?.type === "market" && prev.market.id === id
                    ? { ...prev, market: m }
                    : prev,
                );
              }}
            />
          )}
          {modal.type === "wallet" && (
            <div className="form-stack">
              <span className="network">
                <span />
                Avalanche Fuji · 43113
              </span>
              <b>{wallet?.name}</b>
              <div className="address-box">{account}</div>
              <div className="balance-panel compact">
                <div>
                  <span>Tu saldo</span>
                  <h2>
                    {snapshot ? fmt(snapshot.balance) : '—'} <small>créditos</small>
                  </h2>
                </div>
              </div>
              <button
                className="primary"
                disabled={!canAct || snapshot?.registered}
                onClick={() =>
                  write("Obtener 1.000 créditos", () =>
                    signerContract().register(),
                  )
                }
              >
                {snapshot?.registered
                  ? "Ya recibiste tus créditos"
                  : "Obtener 1.000 créditos"}
              </button>
              <a
                href="https://build.avax.network/console/primary-network/faucet"
                target="_blank"
                rel="noreferrer"
                className="secondary"
              >
                <ExternalLink size={16} />
                Obtener AVAX de prueba para gas
              </a>
              <button
                className="secondary"
                onClick={() => {
                  disconnect();
                  setModal(null);
                }}
              >
                <LogOut size={16} />
                Desconectar de FriendMarket
              </button>
              <p className="muted">
                Puedes revocar el permiso del sitio desde las conexiones de
                {wallet?.name || "tu billetera"}.
              </p>
            </div>
          )}
          {modal.type === "link" && (
            <div className="form-stack">
              <p>Copia este enlace para tus invitados.</p>
              <textarea
                readOnly
                value={modal.url}
                onFocus={(e) => e.target.select()}
              />
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef(),
    closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    const listener = (e) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const els = [
          ...ref.current.querySelectorAll(
            'button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]',
          ),
        ];
        if (!els.length) return;
        const first = els[0],
          last = els.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", listener);
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", listener);
      document.body.style.overflow = prior;
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="modal-header">
          <h2>{title}</h2>
          <button
            className="icon-btn"
            aria-label="Cerrar ventana"
            onClick={close}
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function Setup({ address, account, busy, adopt, deploy, connect, onError }) {
  const [value, setValue] = useState(address),
    [checking, setChecking] = useState(false);
  return (
    <div className="form-stack">
      <p>
        Todos tus amigos deben usar <b>la misma dirección de contrato</b>. Los
        enlaces compartidos ya la incluyen.
      </p>
      <div className="setup-step">
        <span>1</span>
        <div>
          <h3>Conecta tu wallet de prueba</h3>
          <p>
            La aplicación solicitará Avalanche Fuji. Necesitas AVAX de testnet
            para el gas.
          </p>
          {!account ? (
            <button className="secondary" onClick={connect}>
              Conectar wallet
            </button>
          ) : (
            <b className="yes-text">{short(account)} conectada</b>
          )}
        </div>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setChecking(true);
          try {
            await adopt(value);
          } catch (e) {
            onError(e);
          } finally {
            setChecking(false);
          }
        }}
      >
        <label>
          Contrato existente en Fuji
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="0x…"
            required
          />
        </label>
        <button className="primary" disabled={checking || busy}>
          {checking ? "Verificando código…" : "Usar este contrato"}
        </button>
      </form>
      <div className="divider">O CREA EL ESPACIO DE TU GRUPO</div>
      <div className="setup-step">
        <span>2</span>
        <div>
          <h3>Despliega FriendMarket una sola vez</h3>
          <p>
            El contrato compilado se enviará desde tu billetera. Firma con una
            cuenta de prueba; el valor enviado es 0 AVAX y solo se paga gas de
            Fuji.
          </p>
          <button
            className="secondary"
            disabled={!account || busy}
            onClick={deploy}
          >
            <Plus size={17} />
            {busy ? "Esperando confirmación…" : "Desplegar contrato en Fuji"}
          </button>
        </div>
      </div>
      <a
        className="text-btn"
        href="https://build.avax.network/console/primary-network/faucet"
        target="_blank"
        rel="noreferrer"
      >
        Faucet oficial de AVAX de prueba <ExternalLink size={14} />
      </a>
      <div className="info-box">
        <ShieldCheck size={19} />
        <p>
          No ingreses claves ni frases de recuperación. La firma ocurre dentro
          de tu wallet.
        </p>
      </div>
    </div>
  );
}
function Create({
  account,
  ready,
  busy,
  register,
  canRegister,
  connect,
  submit,
}) {
  const [form, setForm] = useState({
      question: "",
      criteria: "",
      referee: "",
      end: localDate(),
      category: 2,
      friends: "",
    }),
    [error, setError] = useState("");
  const field = (k) => ({
    value: form[k],
    onChange: (e) => setForm({ ...form, [k]: e.target.value }),
  });
  return (
    <form
      className="form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          const friends = [
            ...new Set(
              form.friends
                .split(/[\s,;]+/)
                .filter(Boolean)
                .map((a) => getAddress(a)),
            ),
          ];
          if (!friends.length || friends.length > 20)
            throw Error("Agrega entre 1 y 20 wallets invitadas.");
          if (!isAddress(form.referee))
            throw Error("Revisa la dirección del árbitro.");
          const end = Math.floor(new Date(form.end).getTime() / 1000);
          if (end <= Date.now() / 1000)
            throw Error("El cierre debe ser futuro.");
          if (
            new TextEncoder().encode(form.question).length > 280 ||
            new TextEncoder().encode(form.criteria).length > 1200
          )
            throw Error(
              "La pregunta o descripción supera el límite de bytes UTF-8. Acorta el texto.",
            );
          await submit([
            form.question.trim(),
            form.criteria.trim(),
            form.referee,
            end,
            Number(form.category),
            friends,
          ]);
        } catch (e) {
          setError(friendlyError(e));
        }
      }}
    >
      {!account ? (
        <button type="button" className="secondary" onClick={connect}>
          Conecta tu wallet para crear
        </button>
      ) : (
        !ready && (
          <div className="info-box">
            <p>Primero recibe tus 1.000 créditos gratuitos.</p>
            <button
              type="button"
              disabled={!canRegister || busy}
              onClick={register}
            >
              Obtener créditos
            </button>
          </div>
        )
      )}
      <label>
        ¿Qué quieres predecir?
        <input
          {...field("question")}
          placeholder="¿Entregaremos el proyecto antes del viernes?"
          maxLength={200}
          required
        />
      </label>
      <label>
        Descripción, reglas y fuente del resultado
        <textarea
          {...field("criteria")}
          placeholder="Define qué cuenta como Sí y como No, y qué evidencia consultará el árbitro."
          maxLength={800}
          rows={3}
          required
        />
      </label>
      <div className="form-columns">
        <label>
          Categoría
          <select {...field("category")}>
            {CATEGORIES.map((c, i) => (
              <option value={i} key={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Cierre (tu hora local)
          <input type="datetime-local" {...field("end")} required />
        </label>
      </div>
      <label>
        Wallet del árbitro
        <input {...field("referee")} placeholder="0x…" required />
        <small>
          No podrá participar. Tendrá 24 horas desde el cierre para resolver.
        </small>
      </label>
      <label>
        Wallets invitadas
        <textarea
          {...field("friends")}
          placeholder="0x…, 0x…"
          rows={2}
          required
        />
        <small>
          Entre 1 y 20 direcciones separadas por comas. Tu wallet queda invitada
          automáticamente.
        </small>
      </label>
      <div className="info-box">
        <Users size={20} />
        <p>
          La invitación limita la participación. La pregunta y las direcciones
          serán públicas en la blockchain.
        </p>
      </div>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <button className="primary full" disabled={!ready || busy}>
        <Plus size={18} />
        {busy ? "Confirmando…" : "Crear mercado en Fuji"}
      </button>
    </form>
  );
}
function MarketDetail({
  market: m,
  initialSide,
  now,
  account,
  busy,
  canAct,
  registered,
  balance,
  share,
  contract,
  write,
  signerContract,
  connect,
  activate,
  refreshDetail,
}) {
  const [side, setSide] = useState(initialSide ?? true),
    [amount, setAmount] = useState("100"),
    [note, setNote] = useState(""),
    [result, setResult] = useState(true),
    [txHash, setTxHash] = useState("");
  const d = distribution(m),
    closed = now >= m.closesAt,
    referee = same(account, m.referee),
    creator = same(account, m.creator);
  const p = m.position,
    joined = !!p && BigInt(p.amount) > 0n;
  const action = async (label, fn) => {
    const r = await write(label, fn);
    if (r) await refreshDetail(m.id);
  };
  useEffect(() => {
    let stale = false;
    setTxHash("");
    if (contract && p?.blockNumber && account) {
      contract
        .queryFilter(
          contract.filters.Participated(m.id, account),
          p.blockNumber,
          p.blockNumber,
        )
        .then((logs) => {
          if (!stale && logs.length) setTxHash(logs[0].transactionHash);
        })
        .catch(() => {});
    }
    return () => {
      stale = true;
    };
  }, [contract, m.id, p?.blockNumber, account]);
  return (
    <div className="form-stack">
      <div className="detail-category">
        {CATEGORIES[m.category]} ·{" "}
        {m.demo ? "Ejemplo ilustrativo" : `Mercado #${m.id}`}
      </div>
      <h2 className="detail-question">{m.question}</h2>
      <p className="criteria">{m.criteria}</p>
      {m.demo ? (
        <div className="info-box">
          <p>
            Este ejemplo muestra el diseño. No existe en Fuji y no acepta
            participaciones. Activa tu contrato para crear uno real.
          </p>
        </div>
      ) : (
        <>
          <div className="detail-meta">
            <span>
              <Clock size={16} />
              Cierre: {date(m.closesAt)}
            </span>
            <span>
              <ShieldCheck size={16} />
              Árbitro:{" "}
              <a
                href={EXPLORER + "/address/" + m.referee}
                target="_blank"
                rel="noreferrer"
              >
                {short(m.referee)}
              </a>
            </span>
          </div>
          <p className="muted">
            Resolución hasta {date(m.closesAt + 86400)}. Después, cualquiera
            puede activar devoluciones.
          </p>
        </>
      )}
      <div className="pool-breakdown">
        <div className="yes-text">
          <span>Sí</span>
          <b>{fmt(m.yesPool)} créditos</b>
          <small>
            {d.yes === null
              ? "Sin aportes"
              : d.yes.toFixed(1) + "% de créditos"}
          </small>
        </div>
        <div className="no-text">
          <span>No</span>
          <b>{fmt(m.noPool)} créditos</b>
          <small>
            {d.no === null ? "Sin aportes" : d.no.toFixed(1) + "% de créditos"}
          </small>
        </div>
      </div>
      <div className="pool-bar">
        <i style={{ width: (d.yes ?? 50) + "%" }} />
        <i style={{ width: (d.yes === null ? 50 : 100 - d.yes) + "%" }} />
      </div>
      <p className="muted">
        La distribución de créditos no mide la probabilidad del evento.
      </p>
      {m.demo ? (
        <button className="primary" onClick={activate}>
          Configurar mi contrato en Fuji
        </button>
      ) : (
        <>
          {m.state !== 0 && (
            <div className="resolution">
              <Flag size={20} />
              <div>
                <b>
                  {m.state === 2
                    ? "Mercado cancelado · devoluciones habilitadas"
                    : `Resultado confirmado: ${m.outcome ? "Sí" : "No"}`}
                </b>
                <p>{m.resolutionNote}</p>
              </div>
            </div>
          )}
          {joined && (
            <div className="position-box">
              <b>
                Tu aporte: {fmt(p.amount)} créditos a {p.yes ? "Sí" : "No"}
              </b>
              <p>
                {p.claimed
                  ? "Ya cobraste tus créditos."
                  : BigInt(m.claimable || 0) > 0n
                    ? `Tienes ${fmt(m.claimable)} créditos para reclamar.`
                    : m.state === 1
                      ? "Tu alternativa no ganó."
                      : m.state === 0
                        ? "Esperando el resultado."
                        : "Consulta los créditos disponibles."}
              </p>
              {txHash && (
                <a
                  className="text-btn"
                  href={EXPLORER + "/tx/" + txHash}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver participación en Snowtrace <ExternalLink size={14} />
                </a>
              )}
            </div>
          )}
          {BigInt(m.claimable || 0) > 0n && (
            <button
              className="primary full"
              disabled={!canAct}
              onClick={() =>
                action("Reclamar créditos", () => signerContract().claim(m.id))
              }
            >
              Reclamar {fmt(m.claimable)} créditos
            </button>
          )}
          {m.state === 0 && !closed && !joined && (
            <>
              {!account ? (
                <button className="primary" onClick={connect}>
                  Conectar wallet para participar
                </button>
              ) : !registered ? (
                <button
                  className="primary"
                  disabled={!canAct}
                  onClick={() =>
                    action("Obtener créditos", () =>
                      signerContract().register(),
                    )
                  }
                >
                  Obtener 1.000 créditos iniciales
                </button>
              ) : referee ? (
                <p className="info-box">
                  Eres el árbitro. No puedes participar en este mercado.
                </p>
              ) : !m.invited ? (
                <p className="info-box">
                  Esta wallet no está invitada. Usa una de las direcciones
                  acordadas al crear el mercado.
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      !/^\d+$/.test(amount) ||
                      BigInt(amount) < 1n ||
                      BigInt(amount) > BigInt(balance)
                    )
                      return;
                    action("Participar " + (side ? "Sí" : "No"), () =>
                      signerContract().participate(m.id, side, BigInt(amount)),
                    );
                  }}
                >
                  <div className="choice-row large">
                    <button
                      type="button"
                      className={"choice-yes " + (side ? "chosen" : "")}
                      onClick={() => setSide(true)}
                    >
                      Sí {side && <Check size={16} />}
                    </button>
                    <button
                      type="button"
                      className={"choice-no " + (!side ? "chosen" : "")}
                      onClick={() => setSide(false)}
                    >
                      No {!side && <Check size={16} />}
                    </button>
                  </div>
                  <label>
                    Créditos a aportar
                    <input
                      type="number"
                      min="1"
                      max={balance}
                      step="1"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <small>
                      Disponibles: {fmt(balance)}. Una participación por wallet;
                      no se puede modificar.
                    </small>
                  </label>
                  <button className="primary full" disabled={!canAct}>
                    Confirmar aporte a {side ? "Sí" : "No"}
                  </button>
                </form>
              )}
            </>
          )}
          {m.state === 0 && closed && (
            <div className="info-box">
              <Clock size={20} />
              <p>
                Las participaciones cerraron.{" "}
                {now < m.closesAt + 86400
                  ? "El árbitro puede registrar el resultado."
                  : "Venció el plazo de resolución."}
              </p>
            </div>
          )}
          {m.state === 0 && referee && closed && now < m.closesAt + 86400 && (
            <div className="referee-panel">
              <h3>Validar resultado como árbitro</h3>
              <label>
                Resultado
                <select
                  value={String(result)}
                  onChange={(e) => setResult(e.target.value === "true")}
                >
                  <option value="true">Sí</option>
                  <option value="false">No</option>
                </select>
              </label>
              <label>
                Evidencia / justificación
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={300}
                  placeholder="Fuente pública y explicación del resultado"
                />
              </label>
              <p className="muted">
                La resolución es definitiva. Si una alternativa no tiene
                aportes, se devolverán todos los créditos.
              </p>
              <button
                className="primary"
                disabled={!canAct || !note.trim()}
                onClick={() =>
                  action("Resolver mercado", () =>
                    signerContract().resolve(m.id, result, note.trim()),
                  )
                }
              >
                Registrar resultado {result ? "Sí" : "No"}
              </button>
              <button
                className="secondary"
                disabled={!canAct || !note.trim()}
                onClick={() =>
                  action("Cancelar mercado", () =>
                    signerContract().cancel(m.id, note.trim()),
                  )
                }
              >
                Cancelar por evento ambiguo
              </button>
            </div>
          )}
          {m.state === 0 && now >= m.closesAt + 86400 && (
            <button
              className="secondary"
              disabled={!canAct}
              onClick={() =>
                action("Activar devoluciones", () =>
                  signerContract().cancelExpired(m.id),
                )
              }
            >
              Activar devoluciones por vencimiento
            </button>
          )}
          {m.state === 0 && creator && d.total === "0" && (
            <button
              className="secondary"
              disabled={!canAct}
              onClick={() =>
                action("Cancelar mercado vacío", () =>
                  signerContract().cancel(
                    m.id,
                    "Cancelado por creador sin participaciones",
                  ),
                )
              }
            >
              Cancelar mercado sin aportes
            </button>
          )}
          <button
            className="secondary full"
            disabled={busy}
            onClick={() => share(m.id)}
          >
            <LinkIcon size={17} />
            Compartir con mis amigos
          </button>
        </>
      )}
    </div>
  );
}
function Guide() {
  return (
    <div className="guide">
      <div className="eyebrow">UNA PREGUNTA. REGLAS COMPARTIDAS.</div>
      <h1>
        De la conversación
        <br />
        al registro verificable.
      </h1>
      <p className="lead">
        FriendMarket convierte las predicciones de tu grupo en acuerdos con
        condiciones claras. Los créditos son gratuitos y ficticios.
      </p>
      <div className="guide-steps">
        {[
          [
            "Crea la pregunta",
            "Define las reglas, el cierre y una wallet que actuará como árbitro. Invita entre 1 y 20 wallets.",
          ],
          [
            "Comparte tu intuición",
            "Cada invitado elige Sí o No y aporta una cantidad de sus créditos. La participación queda registrada en Fuji.",
          ],
          [
            "Resuelve con evidencia",
            "Después del cierre, solo el árbitro registra el resultado. No puede participar en su propio mercado.",
          ],
          [
            "Reclama tus créditos",
            "El contrato calcula el reparto proporcional. Cada ganador firma su reclamo una sola vez.",
          ],
        ].map(([t, p], i) => (
          <div key={t}>
            <span>{i + 1}</span>
            <h3>{t}</h3>
            <p>{p}</p>
          </div>
        ))}
      </div>
      <section className="explain-card">
        <h2>Un ejemplo con números</h2>
        <p>
          A aporta 100 al Sí, B aporta 300 al Sí y C aporta 600 al No. El fondo
          es 1.000 créditos. Si gana Sí:
        </p>
        <div className="example-math">
          <div>
            <span>A recibe</span>
            <b>250</b>
            <small>100 / 400 × 1.000</small>
          </div>
          <div>
            <span>B recibe</span>
            <b>750</b>
            <small>300 / 400 × 1.000</small>
          </div>
          <div>
            <span>C recibe</span>
            <b>0</b>
            <small>Su alternativa no ganó</small>
          </div>
        </div>
        <p className="muted">
          El cobro incluye el aporte inicial. Se redondea hacia abajo a créditos
          enteros; el sobrante se elimina al cobrar el último ganador.
        </p>
      </section>
      <div className="guide-grid">
        <section className="explain-card">
          <ShieldCheck />
          <h3>¿Qué garantiza el contrato?</h3>
          <p>
            El plazo, los permisos, los aportes, el cálculo y un solo cobro. Las
            reglas no pueden ser cambiadas por el creador.
          </p>
          <p>
            El árbitro aporta el resultado del mundo real: todavía debemos
            confiar en su honestidad.
          </p>
        </section>
        <section className="explain-card">
          <RefreshCw />
          <h3>¿Cuándo se devuelve el aporte?</h3>
          <p>
            Si el árbitro cancela después del cierre, si una alternativa quedó
            vacía al resolver, o si pasan 24 horas sin resultado y alguien
            activa la cancelación.
          </p>
          <p>Cada participante debe reclamar su devolución.</p>
        </section>
      </div>
      <section className="explain-card">
        <h2>Créditos y gas son cosas distintas</h2>
        <p>
          Recibes 1.000 créditos una sola vez por dirección. Viven dentro del
          contrato, no son un token ERC-20 y no se pueden comprar, transferir ni
          retirar por dinero.
        </p>
        <p>
          El AVAX de Fuji paga el gas: el trabajo de procesar tus transacciones.
          Se obtiene gratuitamente en un faucet de testnet. Las lecturas no
          requieren firma.
        </p>
        <a
          href="https://build.avax.network/console/primary-network/faucet"
          target="_blank"
          rel="noreferrer"
          className="text-btn"
        >
          Abrir faucet de Fuji <ExternalLink size={14} />
        </a>
      </section>
      <section className="explain-card">
        <h2>Una invitación no hace privados los datos</h2>
        <p>
          Preguntas, reglas, direcciones y aportes son públicos. El enlace
          permite encontrar un mercado; solo las wallets invitadas pueden
          participar. Una persona puede tener varias wallets: el faucet no
          comprueba identidad.
        </p>
        <p>
          La web y el árbitro son componentes centralizados. Las reglas y los
          saldos se ejecutan en Avalanche Fuji. No hay mercado secundario ni
          probabilidades calculadas.
        </p>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
