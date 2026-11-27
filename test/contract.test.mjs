import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import ganache from "ganache";
import { BrowserProvider, ContractFactory, ZeroAddress } from "ethers";
import artifact from "../src/generated/FriendMarket.json" with { type: "json" };
import {
  readSnapshot,
  readMarket,
  distribution,
  makeShareLink,
  verifyContract,
} from "../src/chain.mjs";
let rpc, p, s, a, c;
before(async () => {
  rpc = ganache.provider({
    logging: { quiet: true },
    chain: { chainId: 43113, hardfork: "shanghai" },
    wallet: { totalAccounts: 8 },
    miner: { timestampIncrement: 0 },
  });
  p = new BrowserProvider(rpc, undefined, { cacheTimeout: -1 });
  p.pollingInterval = 10;
  s = await Promise.all(Array.from({ length: 8 }, (_, i) => p.getSigner(i)));
  a = await Promise.all(s.map((x) => x.getAddress()));
});
after(async () => {
  await p.destroy();
  await rpc.disconnect();
});
async function fresh() {
  c = await new ContractFactory(artifact.abi, artifact.bytecode, s[0]).deploy();
  await c.waitForDeployment();
  for (const i of [0, 1, 2, 3, 4])
    await (await c.connect(s[i]).register()).wait();
  return c;
}
async function now() {
  return Number(
    (
      await rpc.request({
        method: "eth_getBlockByNumber",
        params: ["latest", false],
      })
    ).timestamp,
  );
}
async function move(t) {
  await rpc.request({ method: "evm_setTime", params: [t * 1000] });
  await rpc.request({ method: "evm_mine", params: [] });
}
async function create(opts = {}) {
  const close = opts.close ?? (await now()) + 100;
  await (
    await c.createMarket(
      "¿Entregaremos a tiempo?",
      "Sí si el enlace queda publicado antes del cierre.",
      a[3],
      close,
      2,
      opts.friends ?? [a[1], a[2], a[4]],
    )
  ).wait();
  return { id: await c.marketCount(), close };
}
async function bet(i, id, yes, n) {
  await (await c.connect(s[i]).participate(id, yes, n)).wait();
}
async function reject(fn, reason) {
  await assert.rejects(fn, (e) => {
    assert.ok(
      String(e.reason || e.message).includes(reason),
      `${reason}: ${e}`,
    );
    return true;
  });
}
async function invariant() {
  const balances = await Promise.all(a.map((x) => c.credits(x)));
  assert.equal(
    balances.reduce((x, y) => x + y, 0n) +
      (await c.totalLocked()) +
      (await c.totalBurned()),
    await c.totalIssued(),
  );
}

test("01 · Faucet once per wallet and ledger conservation", async () => {
  await fresh();
  assert.equal(await c.credits(a[0]), 1000n);
  await reject(() => c.register.staticCall(), "Already registered");
  await invariant();
});
test("02 · Market rules, invitations, unique IDs and validation", async () => {
  await fresh();
  const { id } = await create();
  assert.equal(id, 1n);
  assert.equal((await c.getMarket(id)).creator, a[0]);
  assert.equal(await c.invited(id, a[1]), true);
  assert.equal(await c.invited(id, a[5]), false);
  assert.equal((await create()).id, 2n);
  await reject(() => c.getMarket(0), "Unknown market");
  await reject(
    () =>
      c.createMarket.staticCall(
        "",
        "x",
        a[3],
        now().then((x) => x + 60),
        0,
        [a[1]],
      ),
    "Question length",
  );
  await reject(
    () =>
      c.createMarket.staticCall(
        "q",
        "c",
        ZeroAddress,
        now().then((x) => x + 60),
        0,
        [a[1]],
      ),
    "Invalid referee",
  );
  await reject(
    () => c.createMarket.staticCall("q", "c", a[3], 1, 0, [a[1]]),
    "Invalid deadline",
  );
  await reject(
    () =>
      c.createMarket.staticCall(
        "q",
        "c",
        a[3],
        now().then((x) => x + 60),
        5,
        [a[1]],
      ),
    "Invalid category",
  );
  await reject(
    () =>
      c.createMarket.staticCall(
        "q",
        "c",
        a[3],
        now().then((x) => x + 60),
        0,
        [],
      ),
    "1 to 20 friends",
  );
});
test("03 · Variable contributions, recorded positions, pools and events", async () => {
  await fresh();
  const { id } = await create();
  await bet(0, id, true, 100);
  await bet(1, id, true, 300);
  await bet(2, id, false, 600);
  const m = await c.getMarket(id);
  assert.equal(m.yesPool, 400n);
  assert.equal(m.noPool, 600n);
  assert.equal((await c.positions(id, a[1])).amount, 300n);
  assert.equal(await c.credits(a[2]), 400n);
  const logs = await c.queryFilter(c.filters.Participated(id), 0, "latest");
  assert.equal(logs.length, 3);
  assert.equal(logs[1].args.amount, 300n);
  await invariant();
});
test("04 · Permissions, referee exclusion, duplicate and invalid stakes", async () => {
  await fresh();
  const { id } = await create({ friends: [a[1], a[3]] });
  await reject(
    () => c.connect(s[3]).participate.staticCall(id, true, 100),
    "Referee cannot play",
  );
  await reject(
    () => c.connect(s[2]).participate.staticCall(id, true, 100),
    "Not eligible",
  );
  await reject(() => c.participate.staticCall(id, true, 0), "Invalid amount");
  await reject(
    () => c.participate.staticCall(id, true, 1001),
    "Invalid amount",
  );
  await bet(0, id, true, 100);
  await reject(
    () => c.participate.staticCall(id, false, 50),
    "Already participated",
  );
});
test("05 · Exact deadline excludes stakes; only referee resolves after close", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 100);
  await bet(1, id, false, 200);
  await reject(
    () => c.connect(s[3]).resolve.staticCall(id, true, "evidence"),
    "Not ready",
  );
  await reject(
    () => c.resolve.staticCall(id, true, "evidence"),
    "Only referee",
  );
  await move(close);
  await reject(
    () => c.connect(s[2]).participate.staticCall(id, false, 10),
    "Closed",
  );
  await (
    await c.connect(s[3]).resolve(id, true, "Publicación comprobada")
  ).wait();
  assert.equal((await c.getMarket(id)).state, 1n);
  await reject(
    () => c.connect(s[3]).resolve.staticCall(id, false, "changed"),
    "Not ready",
  );
});
test("06 · Proportional reward 250/750, loser rejection, no double claims", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 100);
  await bet(1, id, true, 300);
  await bet(2, id, false, 600);
  await move(close);
  await (await c.connect(s[3]).resolve(id, true, "evidence")).wait();
  assert.equal(await c.claimable(id, a[0]), 250n);
  assert.equal(await c.claimable(id, a[1]), 750n);
  await (await c.claim(id)).wait();
  await (await c.connect(s[1]).claim(id)).wait();
  assert.equal(await c.credits(a[0]), 1150n);
  assert.equal(await c.credits(a[1]), 1450n);
  await reject(() => c.claim.staticCall(id), "Nothing to claim");
  await reject(() => c.connect(s[2]).claim.staticCall(id), "Nothing to claim");
  await invariant();
});
test("07 · Empty market and empty winning side refund instead of divide-by-zero", async () => {
  await fresh();
  let { id, close } = await create();
  await move(close);
  await (await c.connect(s[3]).resolve(id, true, "empty")).wait();
  assert.equal((await c.getMarket(id)).state, 2n);
  ({ id, close } = await create());
  await bet(0, id, true, 125);
  await move(close);
  await (await c.connect(s[3]).resolve(id, false, "No winners")).wait();
  assert.equal(await c.claimable(id, a[0]), 125n);
  await (await c.claim(id)).wait();
  assert.equal(await c.credits(a[0]), 1000n);
  await invariant();
});
test("08 · Creator cannot cancel funded market; referee may void after close", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 20);
  await bet(1, id, false, 70);
  await reject(() => c.cancel.staticCall(id, "change"), "Cannot cancel");
  await reject(
    () => c.connect(s[3]).cancel.staticCall(id, "early"),
    "Cannot cancel",
  );
  await move(close);
  await (await c.connect(s[3]).cancel(id, "Evento suspendido")).wait();
  await (await c.claim(id)).wait();
  await (await c.connect(s[1]).claim(id)).wait();
  assert.equal(await c.credits(a[1]), 1000n);
  await reject(() => c.claim.staticCall(id), "Nothing to claim");
  await invariant();
});
test("09 · Timeout boundary at 24 h: resolution expires and anyone cancels", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 33);
  await bet(1, id, false, 67);
  await move(close + 86399);
  await reject(() => c.cancelExpired.staticCall(id), "Not expired");
  await move(close + 86400);
  await reject(
    () => c.connect(s[3]).resolve.staticCall(id, true, "late"),
    "Resolution expired",
  );
  await (await c.connect(s[6]).cancelExpired(id)).wait();
  await (await c.claim(id)).wait();
  await (await c.connect(s[1]).claim(id)).wait();
  await invariant();
});
test("10 · Floor rewards, explicit dust burn, conservation across claim order", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 1);
  await bet(1, id, true, 2);
  await bet(2, id, false, 1);
  await move(close);
  await (await c.connect(s[3]).resolve(id, true, "evidence")).wait();
  assert.equal(await c.claimable(id, a[0]), 1n);
  assert.equal(await c.claimable(id, a[1]), 2n);
  await (await c.connect(s[1]).claim(id)).wait();
  await invariant();
  await (await c.claim(id)).wait();
  assert.equal(await c.totalBurned(), 1n);
  assert.equal(await c.totalLocked(), 0n);
  await invariant();
});
test("11 · Frontend adapter reads exact contract data, balances, claims and history", async () => {
  await fresh();
  const { id, close } = await create();
  await bet(0, id, true, 150);
  await bet(1, id, false, 350);
  const address = await c.getAddress();
  const verified = await verifyContract(p, address);
  let snap = await readSnapshot(verified, p, a[0]);
  assert.equal(snap.markets[0].yesPool, "150");
  assert.equal(snap.markets[0].noPool, "350");
  assert.equal(snap.balance, "850");
  assert.equal(snap.history[0].position.amount, "150");
  assert.equal(distribution(snap.markets[0]).yes, 30);
  await move(close);
  await (await c.connect(s[3]).resolve(id, true, "evidence")).wait();
  snap = await readSnapshot(verified, p, a[0]);
  assert.equal(snap.history[0].claimable, "500");
  await (await c.claim(id)).wait();
  snap = await readSnapshot(verified, p, a[0]);
  assert.equal(snap.balance, "1350");
  assert.equal(snap.history[0].position.claimed, true);
  assert.equal(snap.history[0].claimable, "0");
});
test("12 · Native AVAX deposits rejected; unknown addresses fail verification", async () => {
  await fresh();
  await assert.rejects(async () => {
    const tx = await s[0].sendTransaction({
      to: await c.getAddress(),
      value: 1n,
    });
    await tx.wait();
  });
  await reject(() => verifyContract(p, a[7]), "No hay contrato");
});
test("13 · History pagination, empty percentages and share contract identity", async () => {
  await fresh();
  const m1 = await create(),
    m2 = await create();
  await bet(0, m1.id, true, 10);
  await bet(0, m2.id, false, 10);
  const snap = await readSnapshot(c, p, a[0], {
    size: 1,
    historyPage: 1,
    page: 1,
  });
  assert.equal(snap.markets[0].id, 1);
  assert.equal(snap.history[0].id, 1);
  assert.equal(snap.historyCount, 2);
  assert.equal(distribution({ yesPool: "0", noPool: "0" }).yes, null);
  assert.equal(
    new URL(
      makeShareLink("https://example.com/?market=9", await c.getAddress(), 1),
    ).searchParams.get("contract"),
    await c.getAddress(),
  );
});
test("14 · Empty creator cancellation, immutable terminal state and unknown claims", async () => {
  await fresh();
  const { id } = await create();
  await (await c.cancel(id, "Duplicado")).wait();
  await reject(() => c.participate.staticCall(id, true, 10), "Closed");
  await reject(() => c.cancel.staticCall(id, "again"), "Not open");
  await reject(() => c.claim.staticCall(999), "Unknown market");
});
