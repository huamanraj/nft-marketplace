# NFT Marketplace on Sepolia

A full-featured NFT marketplace built with Next.js, shadcn UI, and ethers.js, connecting to smart contracts deployed on the Ethereum Sepolia testnet.

## Features

- **Wallet Integration**
  - Connect/disconnect with MetaMask
  - Network check for Sepolia
  - Display account and balance

- **NFT Marketplace**
  - Browse listed NFTs with filters and sorting
  - Buy NFTs with transaction feedback
  - List your NFTs for sale
  - View NFT details and metadata

- **Collection Management**
  - Create new ERC721 collections
  - View and manage your collections
  - Mint new NFTs to your collections

- **Fractionalization**
  - Convert NFTs into tradable ERC20 tokens
  - Buy and sell fractions
  - Propose and execute buyouts

- **Airdrop**
  - Send NFTs to multiple recipients in one transaction
  - Bulk upload feature for large airdrops

## Tech Stack

- **Frontend**: Next.js, React, JavaScript
- **UI Components**: shadcn UI (based on Tailwind CSS and Radix UI)
- **Web3**: ethers.js v6
- **Storage**: IPFS via Pinata
- **Blockchain**: Ethereum (Sepolia Testnet)

## Smart Contracts

The marketplace connects to the following smart contracts deployed on Sepolia:

- **NFT Marketplace**: 0x1ce9370f9fF9d66577508578Ef6DcAA07aE1beC8
- **Collection Factory**: 0xa03Ae601a5e5b5cFC60228A18ae385453cC044B5
- **Airdrop Contract**: 0x46B8833CCe31ef4B38A2610F60ED0fE3C4644288
- **Sample Collection**: 0x1C4d88F8290a8c52c880f3f0664466b43BC88061
- **Fractional NFT**: 0xA5Fe89e65356Ea2cb53A3527e248E150B4F2741f

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn/bun
- MetaMask browser extension
- Sepolia ETH (get from a faucet)
- Pinata API key for IPFS storage

### Environment Setup

Create a `.env.local` file in the frontend directory:

```
NEXT_PUBLIC_PINATA_API_KEY=your_pinata_api_key
NEXT_PUBLIC_PINATA_SECRET_API_KEY=your_pinata_secret_api_key
NEXT_PUBLIC_IPFS_GATEWAY=https://your-custom-gateway.mypinata.cloud/ipfs/
```

### Installation

```bash
# Install dependencies
npm install
# or
yarn install
# or
bun install

# Run development server
npm run dev
# or
yarn dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Connect Wallet**: Click "Connect Wallet" in the navbar and approve the MetaMask connection
2. **Explore Marketplace**: Browse listed NFTs on the marketplace page
3. **Create Collection**: Deploy your own NFT collection with custom parameters
4. **Mint NFT**: Create a new NFT by uploading an image and metadata to IPFS
5. **List for Sale**: List your NFTs on the marketplace
6. **Fractionalize**: Convert your NFT into tradable fractions

## Project Structure

- `/src/app`: Next.js app router pages
- `/src/components`: Reusable UI components
- `/src/context`: React context providers
- `/src/services`: Service integrations (Pinata, etc.)
- `/src/abi`: Smart contract ABIs
- `/src/lib`: Utility functions

## License

MIT