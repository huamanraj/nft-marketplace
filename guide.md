NFT Marketplace v2 — Beginner’s Guide

This guide explains what NFTs are, how they work at a high level, and how to use this platform end-to-end (collections, minting, viewing, listing, buying, auctions, airdrops, and troubleshooting).

## What is an NFT?
- An NFT (Non-Fungible Token) is a unique digital token on a blockchain (like Ethereum). Each token has a unique ID and can point to metadata (name, image, attributes) and media (image/video) typically stored on IPFS.
- “Non-fungible” means it isn’t interchangeable 1:1 with another token (unlike ERC-20 tokens). Each NFT can have different metadata, rarity, and value.

## How NFTs work (simplified)
1. A smart contract (ERC-721) defines a collection of NFTs and manages ownership, minting, and transfers.
2. When you “mint”, the contract creates a new token ID, assigns it to a wallet address, and sets a tokenURI with the NFT’s metadata.
3. Wallets sign transactions to mint, transfer, or list NFTs. Read-only actions (like viewing name/symbol/tokenURI) use a blockchain provider.
4. Marketplaces are separate contracts or apps that facilitate listing, auctions, and sales for NFTs you own.

## Core pieces in this project
- Contracts
  - CollectionFactory.sol: Deploys new ERC-721 collections with parameters like maxSupply and mintPrice.
  - NFTCollection.sol: The ERC-721 contract for your specific collection; supports minting, owner mint, whitelist, and toggling public mint.
  - NFTMarketplace.sol: Lists, buys, auctions (minimal ABI included for demo flows).
  - Utilities (Airdrop, Fractional) are included for advanced scenarios.
- Frontend (Next.js)
  - Collections: create/manage collections; toggle public mint; view tokens in a collection.
  - Mint: upload media + metadata to IPFS and mint into a selected collection.
  - Marketplace: list/buy, auctions (stubs), and a “My NFTs” tab to see owned tokens.

## Getting set up (local)
1. Start a local chain (e.g., Hardhat) and deploy contracts using the provided scripts.
2. Ensure your wallet (MetaMask) is connected to the same network (chainId 31337).
3. Frontend reads default addresses from frontend/src/lib/contracts.js. You can override via env variables or update addresses after deployment.
4. Connect wallet in the UI when prompted.

## Creating a Collection
- Go to “Collections” → “Create Collection”.
- Fill in:
  - Name, Symbol
  - Max Supply (maximum tokens allowed)
  - Mint Price (ETH) — users must pay this to mint
  - Optional description/image (uploaded to IPFS for display elsewhere)
- Pay the deployment fee (from CollectionFactory.deploymentFee).
- After the transaction confirms, your collection appears in “My Collections”.
- Use “Enable/Disable Mint” to toggle public minting.
- Click “View” to open the collection’s detail page at /collection/[address] and see minted tokens.

## Minting an NFT
- Go to “Mint”.
- Select your collection.
- Upload an image and fill metadata (name, description, optional attributes JSON).
- The app uploads the image and metadata to IPFS and mints a token with the resulting tokenURI.
- If the collection has a non-zero mint price, your wallet will pay it to the collection contract.
- After minting:
  - View inside the collection at “Collections” → “View”.
  - Or see it under “Marketplace” → “My NFTs”.

## Viewing your NFTs
- Inside a specific collection: “Collections” → “View”.
  - Shows minted token IDs, owners, and thumbnail based on metadata image.
- All owned NFTs: “Marketplace” → “My NFTs”.
  - Aggregates tokens owned by your wallet across your collections (demo scan).

## Listing & Buying (demo flow)
- List: “Marketplace” → “List NFT”. Provide NFT contract address and token ID you own, set a price, confirm.
- Buy: In “Browse” (when listings exist), click “Buy Now” and confirm.
- Auctions: Create an auction with starting price and duration; place bids. (Flows are stubbed/minimal for demo.)

## Airdrop (batch transfer)
- The AirdropContract lets you batch transfer ERC-721 tokens to another address. Useful for giveaways.
- Frontend contains a module stub; wire up as needed and ensure approvals/ownership are correct.

## Fractionalization (advanced)
- FractionalNFT.sol demonstrates a basic pattern for buyout/redeem flows. Not enabled in main UI by default. Requires careful UX and audits for production.

## Network & addresses
- Default local addresses are in deployments/localhost-31337.json and mirrored in frontend/src/lib/contracts.js.
- If you redeploy, update the frontend addresses or provide env vars (e.g., NEXT_PUBLIC_*) to point to your new contracts.

## Fees and permissions
- Collection deployment requires paying deploymentFee to the factory.
- Minting requires sending mintPrice (in wei) to the collection, unless owner mints.
- Only the collection owner can toggle public mint, whitelist addresses, withdraw funds, or owner-mint.

## Storage & metadata
- Media and metadata are uploaded to IPFS (via Pinata in this project).
- The NFT stores a tokenURI pointing to the IPFS JSON. The JSON includes fields like name, description, image, and attributes.
- The frontend converts ipfs:// URIs to a public gateway for display.

## Common troubleshooting
- “Unsupported network”: Switch your wallet to the expected network (e.g., Hardhat 31337) and refresh.
- “No code at factory address”: Contracts not deployed on the current network or wrong addresses — redeploy or update addresses.
- “contract runner does not support calling/sending transactions”: Ensure read calls use a Provider and write calls use a Signer (UI does this). If it persists, reconnect your wallet.
- “invalid BigNumberish”: Always convert human ETH to wei using parseEther("0.01") for inputs sent to contracts. Display values can use formatEther.
- Images not showing: Confirm your metadata JSON image field is set and accessible via an IPFS gateway.

## Security & production notes
- This is a demo/reference implementation. Before mainnet:
  - Perform audits and comprehensive testing.
  - Rate-limit metadata uploads, validate inputs, handle large collections efficiently (indexing/events instead of naive scans).
  - Implement pagination, caching, retries for IPFS.
  - Protect admin actions; consider role-based access control.

## Quick checklist
- Wallet connected to correct network
- Contracts deployed; addresses configured in frontend
- Create a collection, enable public mint
- Mint NFTs (IPFS upload succeeds)
- View in collection page and in marketplace “My NFTs”
- List/buy or try auctions as needed

If you want a more detailed step-by-step with screenshots or want this guide in-app, we can add an onboarding tour and help modals.


