import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import ganache from "ganache";
import { BrowserProvider, ContractFactory } from "ethers";
import { discoverWallets, watchWallet } from "../src/wallets.mjs";
import { connectWallet, assertWalletSession, friendlyError, artifact, verifyContract, readSnapshot } from "../src/chain.mjs";
const account = "0x0000000000000000000000000000000000000001";
function fake(options = {}) {
  const calls = [];
  let chain = options.chain || "0xa869";
  return {
    calls,
    async request({ method, params }) {
      calls.push({ method, params });
      if (method === "eth_requestAccounts" && options.reject) throw { code: 4001 };
      if (method === "eth_accounts" || method === "eth_requestAccounts") return [account];
      if (method === "eth_chainId") return chain;
      if (method === "wallet_switchEthereumChain") {
        if (options.unknown && !calls.some((c) => c.method === "wallet_addEthereumChain")) throw { code: 4902 };
        if (!options.stuck) chain = params[0].chainId;
        return null;
      }
      if (method === "wallet_addEthereumChain") return null;
      throw Error(method);
    },
  };
}
function announce(target, rdns, provider) {
  const event = new Event("eip6963:announceProvider");
  event.detail = { info: { rdns }, provider };
  target.dispatchEvent(event);
}
test("Wallet discovery keeps Core and MetaMask separate when both are installed", () => {
  const target = new EventTarget(), core = fake(), metamask = fake();
  target.ethereum = metamask;
  target.addEventListener("eip6963:requestProvider", () => {
    announce(target, "app.core.extension", core);
    announce(target, "io.metamask", metamask);
  });
  const d = discoverWallets(target);
  assert.equal(d.get("core"), core);
  assert.equal(d.get("metamask"), metamask);
  assert.equal(core.calls.length + metamask.calls.length, 0);
  d.stop();
});
test("Core-only legacy provider is not misidentified as MetaMask", () => {
  const target = new EventTarget();
  target.ethereum = target.avalanche = { ...fake(), isMetaMask: true };
  const d = discoverWallets(target);
  assert.equal(d.get("core"), target.avalanche);
  assert.equal(d.get("metamask"), null);
  d.stop();
});
test("MetaMask-only fallback and missing extension are explicit", () => {
  const target = new EventTarget();
  target.ethereum = { ...fake(), isMetaMask: true };
  const d = discoverWallets(target);
  assert.equal(d.get("metamask"), target.ethereum);
  assert.equal(d.get("core"), null);
  d.stop();
});
test("Late announcements work and malformed/unknown provider metadata is ignored", () => {
  const target = new EventTarget(), d = discoverWallets(target), core = fake();
  announce(target, "app.core.extension", {});
  announce(target, "unknown", fake());
  assert.equal(d.get("core"), null);
  announce(target, "app.core.extension", core);
  announce(target, "app.core.extension", fake());
  assert.equal(d.get("core"), core);
  d.stop();
});
test("Connection checks Fuji and keeps the exact selected provider", async () => {
  const rpc = fake(), w = await connectWallet(rpc);
  assert.equal(w.eip1193, rpc);
  assert.equal(w.account, account);
  await assertWalletSession(w);
  assert.ok(!rpc.calls.some((c) => c.method.startsWith("wallet_")));
  w.provider.destroy();
});
test("Unknown Fuji chain is added then switched with chain ID 43113", async () => {
  const rpc = fake({ chain: "0x1", unknown: true }), w = await connectWallet(rpc);
  assert.equal(rpc.calls.find((c) => c.method === "wallet_addEthereumChain").params[0].chainId, "0xa869");
  assert.equal((await w.provider.getNetwork()).chainId, 43113n);
  w.provider.destroy();
});
test("Rejects denied connection, absent wallet and a wallet that stays on mainnet", async () => {
  await assert.rejects(connectWallet(fake({ reject: true })), (e) => e.code === 4001);
  await assert.rejects(connectWallet(null), /billetera seleccionada/);
  await assert.rejects(connectWallet(fake({ chain: "0x1", stuck: true })), /43113/);
  assert.match(friendlyError({ code: "ACTION_REJECTED" }), /billetera/);
});
test("Session guard rejects account or chain changes before any transaction", async () => {
  for (const [chain, accounts] of [["0x1", [account]], ["0xa869", []], ["0xa869", ["0x2"]]]) {
    const calls = [];
    await assert.rejects(assertWalletSession({ account, eip1193: {
      async request({ method }) { calls.push(method); return method === "eth_chainId" ? chain : accounts; },
    } }), /red o cuenta/);
    assert.ok(!calls.includes("eth_sendTransaction"));
  }
});
test("Lifecycle listens only to the selected wallet and removes all listeners", () => {
  const core = new EventEmitter(), other = new EventEmitter();
  let changes = 0;
  const stop = watchWallet(core, () => changes++);
  other.emit("accountsChanged", []);
  core.emit("accountsChanged", []);
  core.emit("chainChanged", "0x1");
  core.emit("disconnect");
  assert.equal(changes, 3);
  stop();
  core.emit("accountsChanged", []);
  assert.equal(changes, 3);
});
// These are simulated EIP-1193 extensions over a LOCAL EVM, not real extension/Fuji tests.
for (const selected of ["core", "metamask"]) {
  test(`${selected}: selected adapter creates, participates, resolves and claims on local EVM`, async () => {
    const rpc = ganache.provider({ logging: { quiet: true }, chain: { chainId: 43113, hardfork: "shanghai" } });
    const base = new BrowserProvider(rpc, undefined, { cacheTimeout: -1 });
    base.pollingInterval = 10;
    const sessions = [];
    try {
      const addresses = await rpc.request({ method: "eth_accounts" });
      const c = await new ContractFactory(artifact.abi, artifact.bytecode, await base.getSigner()).deploy();
      await c.waitForDeployment();
      for (const index of [0, 1, 2]) {
        const target = new EventTarget();
        const chosen = { async request({ method, params }) {
          if (method === "eth_requestAccounts" || method === "eth_accounts") return [addresses[index]];
          if (method === "eth_sendTransaction") assert.equal(params[0].from.toLowerCase(), addresses[index].toLowerCase());
          return rpc.request({ method, params });
        } };
        const unused = { request() { throw Error("Wrong wallet called"); } };
        target.ethereum = unused;
        const d = discoverWallets(target);
        announce(target, "app.core.extension", selected === "core" ? chosen : unused);
        announce(target, "io.metamask", selected === "metamask" ? chosen : unused);
        const w = await connectWallet(d.get(selected));
        w.provider.pollingInterval = 10;
        sessions.push(w);
        d.stop();
      }
      const write = async (i, fn) => {
        await assertWalletSession(sessions[i]);
        return (await fn(c.connect(sessions[i].signer))).wait();
      };
      await write(0, (c) => c.register());
      await write(1, (c) => c.register());
      const block = await rpc.request({ method: "eth_getBlockByNumber", params: ["latest", false] });
      const closes = Number(block.timestamp) + 300;
      await write(0, (c) => c.createMarket("¿Prueba local?", "Sí al completar", addresses[2], closes, 2, [addresses[1]]));
      await write(0, (c) => c.participate(1, true, 100));
      await write(1, (c) => c.participate(1, false, 100));
      await rpc.request({ method: "evm_setTime", params: [(closes + 1) * 1000] });
      await rpc.request({ method: "evm_mine", params: [] });
      await write(2, (c) => c.resolve(1, true, "Prueba local completada"));
      await write(0, (c) => c.claim(1));
      const verified = await verifyContract(base, await c.getAddress());
      const s = await readSnapshot(verified, base, addresses[0]);
      assert.equal(s.balance, "1100");
      assert.equal(await c.credits(addresses[1]), 900n);
      assert.equal(s.history[0].position.claimed, true);
      assert.equal(s.markets[0].state, 1);
      assert.equal(await c.totalLocked(), 0n);
      assert.equal(await c.totalIssued(), 2000n);
    } finally {
      sessions.forEach((w) => w.provider.destroy());
      base.destroy();
      await rpc.disconnect();
    }
  });
}
