import { JsonRpcProvider } from "ethers";
const provider = new JsonRpcProvider(
  "https://api.avax-test.network/ext/bc/C/rpc",
  undefined,
  { batchMaxCount: 1 },
);
try {
  const network = await provider.getNetwork();
  if (network.chainId !== 43113n) throw Error("Wrong chain");
  const block = await provider.getBlock("latest");
  console.log(
    JSON.stringify(
      {
        network: "Avalanche Fuji",
        chainId: Number(network.chainId),
        block: block.number,
        timestamp: block.timestamp,
        contractDeployed: false,
      },
      null,
      2,
    ),
  );
} catch (e) {
  console.error("Fuji RPC check failed:", e.shortMessage || e.message);
  process.exitCode = 1;
} finally {
  provider.destroy();
}
