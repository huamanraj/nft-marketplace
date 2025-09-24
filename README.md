### NFT Marketplace v2

Modern full‑stack Web3 application for creating ERC‑721 collections, minting NFTs, listing/buying on a marketplace, simple auctions (demo), batch airdrops, and a basic fractionalization example. Contracts are written with Hardhat and OpenZeppelin. Frontend is Next.js 15 with Tailwind UI.

---

## Features
- **Create collections**: Deploy ERC‑721 collections with name, symbol, max supply, and mint price via `CollectionFactory`.
- **Minting**: Public or owner mint, IPFS uploads via Pinata, tokenURI metadata.
- **Marketplace**: List and buy flow; simple auction stubs for demo/testing.
- **Airdrop**: Batch transfer helper using `AirdropContract`.
- **Fractionalization (demo)**: Example `FractionalNFT` contract and flow.
- **Sepolia + Local**: Preconfigured for Sepolia testnet; easy local development on Hardhat.

## Tech Stack
- Smart contracts: Solidity 0.8.28, Hardhat, OpenZeppelin
- Frontend: Next.js 15, React 19, Tailwind CSS 4, Ethers v6
- Storage: IPFS via Pinata

## Monorepo Layout
- `contracts/` — Solidity sources (`collections/`, `factory/`, `marketplace/`, `utils/`, `fractionalization/`)
- `artifacts/` — Build artifacts (auto‑generated)
- `typechain-types/` — Typechain typings (auto‑generated)
- `scripts/deploy.ts` — One‑shot deploy script (marketplace, factory, airdrop, sample collection, optional fractional)
- `deployments/` — Saved deployment addresses per network
- `frontend/` — Next.js app and ABIs

## Prerequisites
- Node.js ≥ 20
- PNPM/Yarn/NPM (any) and Git
- MetaMask (for interacting via browser)

## Install
```bash
# from repo root
pnpm install  # or npm install / yarn

# frontend deps
cd frontend && pnpm install  # or npm / yarn
```

## Environment Variables (Frontend)
Copy `frontend/env.example` → `frontend/.env.local` and fill values:

- **NEXT_PUBLIC_PINATA_API_KEY**: your Pinata API key
- **NEXT_PUBLIC_PINATA_SECRET_API_KEY**: your Pinata secret
- **NEXT_PUBLIC_IPFS_GATEWAY**: optional custom gateway, e.g. 


## Develop Locally
1) Start Hardhat node
```bash
pnpm hardhat node
```

2) In another terminal, deploy contracts to localhost
```bash
pnpm hardhat run scripts/deploy.ts --network localhost
```

3) Start the frontend
```bash
cd frontend
pnpm dev
# open http://localhost:3000
```

4) Connect MetaMask to Hardhat (chainId 31337) and use the UI:
- Create a collection, enable public mint
- Mint NFTs (uploads to IPFS via Pinata)
- View in `Collections` or `Marketplace → My NFTs`
- List and buy (demo flows)

## Deploy to Sepolia
Configure your RPC URL and private key securely. The sample `hardhat.config.ts` contains placeholders; prefer environment variables.

```ts
// hardhat.config.ts (suggested)
import 'dotenv/config'

sepolia: {
  url: process.env.SEPOLIA_RPC_URL!,
  accounts: [process.env.SEPOLIA_DEPLOYER_KEY!],
}
```

Then deploy:
```bash
pnpm hardhat run scripts/deploy.ts --network sepolia
```

Deployment outputs are saved to `deployments/sepolia-11155111.json`. Update `frontend/src/context/Web3Context.js` addresses to match.

## Frontend Scripts
From `frontend/`:
```bash
pnpm dev     # run locally (Next.js 15 with Turbopack)
pnpm build   # production build
pnpm start   # start production server
pnpm lint    # lint
```

## Common Flows
- **Create Collection**: pay factory `deploymentFee`, set max supply and mint price.
- **Enable Public Mint**: toggle on your collection.
- **Mint NFT**: upload image+metadata to IPFS, confirm transaction with mint price.
- **List/Buy**: list owned token with price; buy from marketplace view.
- **Airdrop**: batch transfer using `AirdropContract` (ensure approvals/ownership).
- **Fractionalize (demo)**: deploy `FractionalNFT`, transfer an ERC‑721 into it, explore buyout/redeem patterns.

## ABIs
Frontend ABIs are under `frontend/src/abi/`. Contracts include:
- `NFTMarketplace.json`
- `CollectionFactory.json`
- `AirdropContract.json`
- `NFTCollection.json`
- `FractionalNFT.json`

## Troubleshooting
- **Unsupported network**: Switch wallet to Sepolia or Hardhat 31337.
- **Wrong addresses**: Redeploy and update `CONTRACT_ADDRESSES` in the frontend.
- **IPFS images not showing**: Verify metadata `image` and gateway URL.
- **BigNumberish/decimals**: Use `ethers.parseEther('0.01')` for inputs; display with `formatEther`.
- **Provider/Signer mixups**: Write calls need a Signer; read calls can use Provider.

## Security and Production Notes
- This is a demo/reference implementation. Before mainnet:
  - Audit contracts and perform extensive testing
  - Validate user inputs and rate‑limit uploads
  - Add pagination/indexing for scalable NFT and listing queries
  - Implement role‑based access control for admin actions
  - Never commit private keys or secrets; use environment variables and secret managers

## License
MIT — see `LICENSE` if provided. Otherwise, treat as MIT for demo purposes.

