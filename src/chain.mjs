import {
  BrowserProvider,
  Contract,
  ContractFactory,
  JsonRpcProvider,
  isAddress,
  keccak256,
  getAddress,
} from "ethers";
import artifact from "./generated/FriendMarket.json" with { type: "json" };
export const FUJI = {
  chainId: "0xa869",
  chainName: "Avalanche Fuji C-Chain",
  nativeCurrency: { name: "AVAX", symbol: "AVAX", decimals: 18 },
  rpcUrls: ["https://api.avax-test.network/ext/bc/C/rpc"],
  blockExplorerUrls: ["https://testnet.snowtrace.io"],
};
export const PROJECT_CONTRACT = "0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051";
export const EXPLORER = "https://testnet.snowtrace.io";
export const CATEGORIES = [
  "Deportes",
  "Economía",
  "Universidad",
  "Entretenimiento",
  "Otros",
];
export { artifact };
export function readonlyProvider() {
  return new JsonRpcProvider(FUJI.rpcUrls[0], 43113, {
    staticNetwork: true,
    batchMaxCount: 1,
    cacheTimeout: -1,
  });
}
export async function connectWallet(ethereum) {
  if (!ethereum)
    throw Error("Instala y desbloquea la billetera seleccionada; luego recarga la página.");
  await ethereum.request({ method: "eth_requestAccounts" });
  const current = await ethereum.request({ method: "eth_chainId" });
  if (current.toLowerCase() !== FUJI.chainId) {
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI.chainId }],
      });
    } catch (e) {
      if (Number(e.code) !== 4902) throw e;
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [FUJI],
      });
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI.chainId }],
      });
    }
  }
  const provider = new BrowserProvider(ethereum, "any");
  try {
    if ((await provider.getNetwork()).chainId !== 43113n)
      throw Error("Selecciona Avalanche Fuji (43113) en tu billetera. En Core, activa Testnet Mode.");
    const signer = await provider.getSigner();
    return { provider, signer, account: await signer.getAddress(), eip1193: ethereum };
  } catch (e) {
    provider.destroy();
    throw e;
  }
}
// Re-read the selected extension before every write; never use the shared global.
export async function assertWalletSession(wallet) {
  const accounts = await wallet.eip1193.request({ method: "eth_accounts" });
  const chain = await wallet.eip1193.request({ method: "eth_chainId" });
  if (chain.toLowerCase() !== FUJI.chainId ||
      accounts[0]?.toLowerCase() !== wallet.account.toLowerCase())
    throw Error("La red o cuenta cambió. Conecta tu wallet nuevamente.");
}
export async function verifyContract(provider, address) {
  if (!isAddress(address))
    throw Error("Ingresa una dirección de contrato válida (0x…).");
  const code = await provider.getCode(address);
  if (code === "0x") throw Error("No hay contrato en esa dirección de Fuji.");
  if (keccak256(code) !== artifact.runtimeHash)
    throw Error(
      "El código no coincide con esta versión de FriendMarket. Usa el contrato desplegado desde esta app.",
    );
  return new Contract(getAddress(address), artifact.abi, provider);
}
export async function deployContract(signer) {
  if ((await signer.provider.getNetwork()).chainId !== 43113n)
    throw Error("El despliegue solo está habilitado en Fuji.");
  return new ContractFactory(artifact.abi, artifact.bytecode, signer).deploy();
}
export function normalizeMarket(id, m, now) {
  return {
    id: Number(id),
    creator: m.creator,
    referee: m.referee,
    question: m.question,
    criteria: m.criteria,
    closesAt: Number(m.closesAt),
    category: Number(m.category),
    state: Number(m.state),
    outcome: m.outcome,
    yesPool: m.yesPool.toString(),
    noPool: m.noPool.toString(),
    remaining: m.remaining.toString(),
    resolutionNote: m.resolutionNote,
    closed: now >= Number(m.closesAt),
  };
}
export function distribution(m) {
  const y = BigInt(m.yesPool),
    n = BigInt(m.noPool),
    t = y + n;
  return {
    yes: t === 0n ? null : Number((y * 10000n) / t) / 100,
    no: t === 0n ? null : Number((n * 10000n) / t) / 100,
    total: t.toString(),
  };
}
export async function readMarket(contract, id, account, blockTag, now) {
  const o = { blockTag };
  const m = normalizeMarket(id, await contract.getMarket(id, o), now);
  if (account) {
    const [p, allowed, reward] = await Promise.all([
      contract.positions(id, account, o),
      contract.invited(id, account, o),
      contract.claimable(id, account, o),
    ]);
    Object.assign(m, {
      position: {
        amount: p.amount.toString(),
        yes: p.yes,
        claimed: p.claimed,
        blockNumber: Number(p.blockNumber),
      },
      invited: allowed,
      claimable: reward.toString(),
    });
  }
  return m;
}
// Read every value in a refresh from one block: no optimistic balances or fabricated transactions.
export async function readSnapshot(
  contract,
  provider,
  account,
  { page = 0, size = 12, historyPage = 0 } = {},
) {
  const block = await provider.getBlock("latest");
  if (!block) throw Error("No se pudo leer el último bloque.");
  const o = { blockTag: block.number },
    count = Number(await contract.marketCount(o));
  const end = count - page * size;
  const ids = Array.from(
    { length: Math.max(0, Math.min(size, end)) },
    (_, i) => end - i,
  );
  const markets = await Promise.all(
    ids.map((id) =>
      readMarket(contract, id, account, block.number, block.timestamp),
    ),
  );
  let balance = "0",
    registered = false,
    history = [],
    historyCount = 0;
  if (account) {
    balance = (await contract.credits(account, o)).toString();
    registered = await contract.registered(account, o);
    historyCount = Number(await contract.historyCount(account, o));
    const hEnd = historyCount - historyPage * size;
    const hIds = await Promise.all(
      Array.from({ length: Math.max(0, Math.min(size, hEnd)) }, (_, i) =>
        contract.historyAt(account, hEnd - 1 - i, o),
      ),
    );
    history = await Promise.all(
      hIds.map((id) =>
        readMarket(contract, id, account, block.number, block.timestamp),
      ),
    );
  }
  return {
    markets,
    count,
    balance,
    registered,
    history,
    historyCount,
    block: block.number,
    now: block.timestamp,
  };
}
const errors = {
  "Already registered": "Ya recibiste tus 1.000 créditos de prueba.",
  "Register first": "Primero obtén tus créditos de prueba.",
  "Not eligible": "Tu wallet debe estar registrada e invitada.",
  "Referee cannot play": "El árbitro no puede participar en su mercado.",
  "Already participated": "Solo puedes participar una vez por mercado.",
  "Invalid amount": "El aporte debe ser un entero positivo dentro de tu saldo.",
  Closed: "El mercado ya cerró.",
  "Only referee": "Solo el árbitro designado puede resolver.",
  "Not ready": "Espera al cierre del mercado.",
  "Resolution expired": "Venció el plazo del árbitro: solicita la devolución.",
  "Nothing to claim": "No tienes créditos pendientes de cobro.",
  "Not expired": "Todavía no transcurren 24 horas desde el cierre.",
  "Cannot cancel":
    "Solo el creador sin aportes o el árbitro después del cierre puede cancelar.",
  "Not open": "El mercado ya está resuelto o cancelado.",
};
export function friendlyError(e) {
  if (e.code === 4001 || e.code === "ACTION_REJECTED")
    return "Rechazaste la solicitud en tu billetera.";
  if (e.code === "INSUFFICIENT_FUNDS")
    return "Necesitas AVAX de Fuji para pagar el gas. Obtén AVAX de prueba en el faucet.";
  const s =
    e.reason ||
    e.shortMessage ||
    e.message ||
    "No se pudo completar la operación.";
  return Object.entries(errors).find(([k]) => s.includes(k))?.[1] || s;
}
export function makeShareLink(origin, address, id) {
  const u = new URL(origin);
  u.search = "";
  u.hash = "";
  u.searchParams.set("contract", address);
  if (id) u.searchParams.set("market", String(id));
  return u.toString();
}
