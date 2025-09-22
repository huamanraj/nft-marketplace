import { ethers } from "hardhat";
import { Contract } from "ethers";

interface DeploymentAddresses {
  marketplace: string;
  collectionFactory: string;
  airdropContract: string;
  sampleCollection?: string;
  fractionalNFT?: string;
}

async function main(): Promise<void> {
  console.log("🚀 Starting NFT Marketplace deployment...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH\n");

  const deployedAddresses: DeploymentAddresses = {
    marketplace: "",
    collectionFactory: "",
    airdropContract: ""
  };

  try {
    // Deploy NFT Marketplace
    console.log("📦 Deploying NFTMarketplace...");
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    const marketplace = await NFTMarketplace.deploy();
    await marketplace.waitForDeployment();
    deployedAddresses.marketplace = await marketplace.getAddress();
    console.log("✅ NFTMarketplace deployed to:", deployedAddresses.marketplace);
    console.log("   Transaction hash:", marketplace.deploymentTransaction()?.hash);

    // Deploy Collection Factory
    console.log("\n📦 Deploying CollectionFactory...");
    const CollectionFactory = await ethers.getContractFactory("CollectionFactory");
    const collectionFactory = await CollectionFactory.deploy();
    await collectionFactory.waitForDeployment();
    deployedAddresses.collectionFactory = await collectionFactory.getAddress();
    console.log("✅ CollectionFactory deployed to:", deployedAddresses.collectionFactory);
    console.log("   Transaction hash:", collectionFactory.deploymentTransaction()?.hash);

    // Deploy Airdrop Contract
    console.log("\n📦 Deploying AirdropContract...");
    const AirdropContract = await ethers.getContractFactory("AirdropContract");
    const airdropContract = await AirdropContract.deploy();
    await airdropContract.waitForDeployment();
    deployedAddresses.airdropContract = await airdropContract.getAddress();
    console.log("✅ AirdropContract deployed to:", deployedAddresses.airdropContract);
    console.log("   Transaction hash:", airdropContract.deploymentTransaction()?.hash);

    // Deploy a sample NFT Collection for testing
    console.log("\n📦 Deploying sample NFTCollection...");
    const NFTCollection = await ethers.getContractFactory("NFTCollection");
    const sampleCollection = await NFTCollection.deploy(
      "Sample NFT Collection",
      "SAMPLE",
      deployer.address,
      10000, // maxSupply
      ethers.parseEther("0.01") // mintPrice: 0.01 ETH
    );
    await sampleCollection.waitForDeployment();
    deployedAddresses.sampleCollection = await sampleCollection.getAddress();
    console.log("✅ Sample NFTCollection deployed to:", deployedAddresses.sampleCollection);
    console.log("   Transaction hash:", sampleCollection.deploymentTransaction()?.hash);

    // Configure marketplace settings
    console.log("\n⚙️  Configuring marketplace settings...");
    
    // Set royalty for sample collection (5%)
    const setRoyaltyTx = await marketplace.setRoyalty(deployedAddresses.sampleCollection, 500);
    await setRoyaltyTx.wait();
    console.log("✅ Royalty set for sample collection (5%)");

    // Enable public minting for sample collection
    const enableMintingTx = await sampleCollection.setPublicMintEnabled(true);
    await enableMintingTx.wait();
    console.log("✅ Public minting enabled for sample collection");

    // Deploy FractionalNFT example (optional)
    console.log("\n📦 Deploying sample FractionalNFT...");
    try {
      // First mint an NFT to fractionalize
      const mintTx = await sampleCollection.ownerMint(
        deployer.address,
        "https://example.com/metadata/1.json"
      );
      const mintReceipt = await mintTx.wait();
      
      if (!mintReceipt) {
        throw new Error("Mint transaction failed");
      }

      // Get the token ID from the mint event
      const tokenId = 1; // First token

      // Approve the NFT for fractionalization
      const approveTx = await sampleCollection.approve(deployer.address, tokenId);
      await approveTx.wait();

      const FractionalNFT = await ethers.getContractFactory("FractionalNFT");
      const fractionalNFT = await FractionalNFT.deploy(
        deployedAddresses.sampleCollection,
        tokenId,
        ethers.parseUnits("1000000", 18), // 1M shares
        ethers.parseEther("10"), // 10 ETH reserve price
        "Fractionalized Sample NFT",
        "F-SAMPLE"
      );
      await fractionalNFT.waitForDeployment();
      deployedAddresses.fractionalNFT = await fractionalNFT.getAddress();
      
      // Transfer the NFT to the fractionalization contract
      const transferTx = await sampleCollection.transferFrom(
        deployer.address,
        deployedAddresses.fractionalNFT,
        tokenId
      );
      await transferTx.wait();
      
      console.log("✅ Sample FractionalNFT deployed to:", deployedAddresses.fractionalNFT);
      console.log("   Transaction hash:", fractionalNFT.deploymentTransaction()?.hash);
    } catch (error) {
      console.log("⚠️  FractionalNFT deployment skipped:", (error as Error).message);
    }

    // Verify contract interactions work
    console.log("\n🔍 Verifying contract interactions...");
    
    const marketplacePlatformFee = await marketplace.platformFee();
    console.log("✅ Marketplace platform fee:", marketplacePlatformFee.toString(), "(2.5%)");
    
    const factoryDeploymentFee = await collectionFactory.deploymentFee();
    console.log("✅ Factory deployment fee:", ethers.formatEther(factoryDeploymentFee), "ETH");
    
    const collectionMaxSupply = await sampleCollection.maxSupply();
    console.log("✅ Sample collection max supply:", collectionMaxSupply.toString());

    // Print deployment summary
    console.log("\n🎉 Deployment completed successfully!");
    console.log("=".repeat(60));
    console.log("DEPLOYMENT SUMMARY");
    console.log("=".repeat(60));
    console.log("NFTMarketplace:", deployedAddresses.marketplace);
    console.log("CollectionFactory:", deployedAddresses.collectionFactory);
    console.log("AirdropContract:", deployedAddresses.airdropContract);
    console.log("Sample NFTCollection:", deployedAddresses.sampleCollection);
    if (deployedAddresses.fractionalNFT) {
      console.log("Sample FractionalNFT:", deployedAddresses.fractionalNFT);
    }
    console.log("=".repeat(60));

    // Save deployment addresses to file
    await saveDeploymentAddresses(deployedAddresses);
    
    console.log("\n💾 Deployment addresses saved to deployments.json");
    console.log("\n🔗 Next steps:");
    console.log("1. Verify contracts on Etherscan (if on mainnet/testnet)");
    console.log("2. Update frontend configuration with contract addresses");
    console.log("3. Test contract interactions");
    console.log("4. Set up proper access controls for production");

  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      
      // Try to extract revert reason if available
      if ('reason' in error) {
        console.error("Revert reason:", (error as any).reason);
      }
      
      if ('code' in error) {
        console.error("Error code:", (error as any).code);
      }
    }
    
    process.exit(1);
  }
}

async function saveDeploymentAddresses(addresses: DeploymentAddresses): Promise<void> {
  const fs = await import('fs/promises');
  const path = await import('path');
  
  try {
    const deploymentsDir = path.join(process.cwd(), 'deployments');
    
    // Create deployments directory if it doesn't exist
    try {
      await fs.access(deploymentsDir);
    } catch {
      await fs.mkdir(deploymentsDir, { recursive: true });
    }
    
    const network = await ethers.provider.getNetwork();
    const deploymentData = {
      network: {
        name: network.name,
        chainId: network.chainId.toString(),
      },
      timestamp: new Date().toISOString(),
      addresses,
    };
    
    const filePath = path.join(deploymentsDir, `${network.name}-${network.chainId}.json`);
    await fs.writeFile(filePath, JSON.stringify(deploymentData, null, 2));
    
    console.log(`Deployment data saved to: ${filePath}`);
  } catch (error) {
    console.warn("Failed to save deployment addresses:", error);
  }
}

// Error handling for unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the deployment
main().catch((error) => {
  console.error("Deployment script failed:", error);
  process.exitCode = 1;
});
