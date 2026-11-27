import solc from "solc";
import fs from "node:fs";
import { keccak256 } from "ethers";
const input = {
  language: "Solidity",
  sources: {
    "contracts/FriendMarket.sol": {
      content: fs.readFileSync("contracts/FriendMarket.sol", "utf8"),
    },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    viaIR: true,
    evmVersion: "shanghai",
    outputSelection: {
      "*": {
        "*": [
          "abi",
          "evm.bytecode.object",
          "evm.deployedBytecode.object",
          "metadata",
        ],
      },
    },
  },
};
const imported = {};
const output = JSON.parse(
  solc.compile(JSON.stringify(input), {
    import: (path) => {
      try {
        const content = fs.readFileSync("node_modules/" + path, "utf8");
        imported[path] = { content };
        return { contents: content };
      } catch {
        return { error: "Import not found: " + path };
      }
    },
  }),
);
for (const e of output.errors || []) console.error(e.formattedMessage);
if (output.errors?.some((e) => e.severity === "error")) process.exit(1);
const c = output.contracts["contracts/FriendMarket.sol"].FriendMarket;
const artifact = {
  contractName: "FriendMarket",
  compiler: solc.version(),
  evmVersion: "shanghai",
  abi: c.abi,
  bytecode: "0x" + c.evm.bytecode.object,
  deployedBytecode: "0x" + c.evm.deployedBytecode.object,
  runtimeHash: keccak256("0x" + c.evm.deployedBytecode.object),
};
fs.mkdirSync("src/generated", { recursive: true });
fs.mkdirSync("artifacts", { recursive: true });
fs.writeFileSync("src/generated/FriendMarket.json", JSON.stringify(artifact));
fs.writeFileSync(
  "artifacts/standard-input.json",
  JSON.stringify(
    { ...input, sources: { ...input.sources, ...imported } },
    null,
    2,
  ),
);
fs.writeFileSync("artifacts/metadata.json", c.metadata);
console.log(
  `Compiled FriendMarket (${artifact.compiler}); runtime ${c.evm.deployedBytecode.object.length / 2} bytes, EVM Shanghai.`,
);
