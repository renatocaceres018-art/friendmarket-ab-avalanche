// EIP-6963 avoids the shared window.ethereum slot when both extensions are installed.
// Wallet metadata is untrusted: use fixed labels/links and never render provider icons.
export const WALLETS = [
  { id: "core", name: "Core Wallet", rdns: "app.core.extension", url: "https://core.app/download/" },
  { id: "metamask", name: "MetaMask", rdns: "io.metamask", url: "https://metamask.io/download/" },
];
const isProvider = (p) => typeof p?.request === "function";
export function discoverWallets(target, onChange = () => {}) {
  const announced = new Map();
  const announce = ({ detail }) => {
    const wallet = WALLETS.find((w) => w.rdns === detail?.info?.rdns);
    if (!wallet || !isProvider(detail?.provider) || announced.has(wallet.id)) return;
    announced.set(wallet.id, detail.provider);
    onChange();
  };
  target.addEventListener("eip6963:announceProvider", announce);
  const request = () => target.dispatchEvent(new Event("eip6963:requestProvider"));
  request();
  return {
    request,
    get(id) {
      if (announced.has(id)) return announced.get(id);
      const core = target.avalanche;
      if (id === "core") return isProvider(core) ? core : null;
      if (id !== "metamask") return null;
      const candidates = Array.isArray(target.ethereum?.providers)
        ? target.ethereum.providers : [target.ethereum];
      // Some wallets advertise isMetaMask for compatibility. Do not mistake Core for MetaMask.
      return candidates.find((p) => isProvider(p) && p.isMetaMask &&
        p !== core && p !== announced.get("core") && !p.isAvalanche && !p.isCore) || null;
    },
    stop() { target.removeEventListener("eip6963:announceProvider", announce); },
  };
}
export function watchWallet(provider, changed) {
  if (!provider?.on) return () => {};
  const events = ["accountsChanged", "chainChanged", "disconnect"];
  for (const name of events) provider.on(name, changed);
  return () => { for (const name of events) provider.removeListener?.(name, changed); };
}
