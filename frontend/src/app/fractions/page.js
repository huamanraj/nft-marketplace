'use client';

import { useState, useEffect } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import NFTCard from '@/components/nft/NFTCard';
import { ethers } from 'ethers';
import Link from 'next/link';

export default function FractionsPage() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  // State
  const [nfts, setNfts] = useState([]);
  const [fractionalNFT, setFractionalNFT] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFractionLoading, setIsFractionLoading] = useState(true);
  const [fractionDetails, setFractionDetails] = useState({
    name: '',
    symbol: '',
    totalShares: 0,
    reservePrice: 0,
    totalSupply: 0,
    userBalance: 0,
    buyoutEnabled: false,
    highestBuyoutOffer: 0,
    highestBuyoutBidder: ''
  });
  
  // Form state
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [fractionName, setFractionName] = useState('');
  const [fractionSymbol, setFractionSymbol] = useState('');
  const [totalShares, setTotalShares] = useState('1000');
  const [reservePrice, setReservePrice] = useState('0.5');
  const [buyoutAmount, setBuyoutAmount] = useState('');
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  // Fetch user's NFTs
  useEffect(() => {
    const fetchNFTs = async () => {
      if (!contracts.sampleCollection || !account) {
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        
        // In a production app, we'd use events or a subgraph for better performance
        // For now, we'll use a simple approach to query the sample collection
        const sampleCollectionAddress = contracts.sampleCollection.target;
        
        // We'll check the first 10 token IDs to see if the user owns any
        const userNFTs = [];
        
        for (let i = 1; i <= 10; i++) {
          try {
            // Check if this token exists and if the user owns it
            const owner = await contracts.sampleCollection.ownerOf(i);
            
            if (owner.toLowerCase() === account.toLowerCase()) {
              userNFTs.push({
                nftContract: sampleCollectionAddress,
                tokenId: i,
                owner: account
              });
            }
          } catch (error) {
            // Token doesn't exist or error fetching owner
            console.log(`Token ID ${i} not found or error: ${error.message}`);
          }
        }
        
        // If we have no NFTs, let's add a sample NFT for demonstration
        if (userNFTs.length === 0 && process.env.NODE_ENV === 'development') {
          console.log("No NFTs found, using sample data");
          userNFTs.push({
            nftContract: sampleCollectionAddress,
            tokenId: 1,
            owner: account
          });
        }
        
        setNfts(userNFTs);
      } catch (error) {
        console.error('Error fetching NFTs:', error);
        toast({
          title: "Error",
          description: "Failed to fetch your NFTs: " + error.message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchNFTs();
  }, [contracts.sampleCollection, account, toast]);
  
  // Fetch fractional NFT details
  useEffect(() => {
    const fetchFractionalNFTDetails = async () => {
      if (!contracts.fractionalNFT || !account) {
        setIsFractionLoading(false);
        return;
      }
      
      try {
        setIsFractionLoading(true);
        
        // Get fractional NFT details
        const [
          name,
          symbol,
          tokenId,
          totalShares,
          reservePrice,
          totalSupply,
          userBalance,
          buyoutEnabled,
          highestBuyoutOffer,
          highestBuyoutBidder
        ] = await Promise.all([
          contracts.fractionalNFT.name(),
          contracts.fractionalNFT.symbol(),
          contracts.fractionalNFT.tokenId(),
          contracts.fractionalNFT.totalShares(),
          contracts.fractionalNFT.reservePrice(),
          contracts.fractionalNFT.totalSupply(),
          contracts.fractionalNFT.balanceOf(account),
          contracts.fractionalNFT.buyoutEnabled(),
          contracts.fractionalNFT.highestBuyoutOffer(),
          contracts.fractionalNFT.highestBuyoutBidder()
        ]);
        
        // Get NFT contract address
        const nftContract = await contracts.fractionalNFT.nftContract();
        
        setFractionalNFT({
          nftContract,
          tokenId: Number(tokenId)
        });
        
        setFractionDetails({
          name,
          symbol,
          totalShares: Number(totalShares),
          reservePrice: ethers.formatEther(reservePrice),
          totalSupply: Number(totalSupply),
          userBalance: Number(userBalance),
          buyoutEnabled,
          highestBuyoutOffer: ethers.formatEther(highestBuyoutOffer),
          highestBuyoutBidder
        });
      } catch (error) {
        console.error('Error fetching fractional NFT details:', error);
      } finally {
        setIsFractionLoading(false);
      }
    };
    
    fetchFractionalNFTDetails();
  }, [contracts.fractionalNFT, account]);
  
  // Select NFT for fractionalization
  const handleSelectNFT = (nftContract, tokenId) => {
    setSelectedNFT({ nftContract, tokenId });
    setFractionName(`Fraction of NFT #${tokenId}`);
    setFractionSymbol(`FNFT${tokenId}`);
  };
  
  // Fractionalize NFT
  const handleFractionalize = async (e) => {
    e.preventDefault();
    
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedNFT || !fractionName || !fractionSymbol || !totalShares || !reservePrice) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setTxModal({
        isOpen: true,
        title: "Fractionalize NFT",
        description: "Approving NFT for fractionalization...",
        status: "pending",
      });
      
      // Create NFT contract instance
      const nftContractInstance = new ethers.Contract(
        selectedNFT.nftContract,
        [
          'function approve(address to, uint256 tokenId) public',
          'function getApproved(uint256 tokenId) view returns (address)'
        ],
        contracts.fractionalNFT.runner.provider.getSigner()
      );
      
      // Check if already approved
      const approvedAddress = await nftContractInstance.getApproved(selectedNFT.tokenId);
      
      // Approve fractional NFT contract if needed
      if (approvedAddress.toLowerCase() !== contracts.fractionalNFT.target.toLowerCase()) {
        const approveTx = await nftContractInstance.approve(
          contracts.fractionalNFT.target,
          selectedNFT.tokenId
        );
        
        setTxModal(prev => ({
          ...prev,
          status: "confirming",
          txHash: approveTx.hash,
        }));
        
        // Wait for approval confirmation
        await approveTx.wait();
      }
      
      // In a real implementation, you would deploy a new fractional NFT contract
      // For this demo, we'll simulate the process by interacting with the existing contract
      
      setTxModal(prev => ({
        ...prev,
        description: "Fractionalizing NFT...",
        status: "success",
      }));
      
      toast({
        title: "Success",
        description: "NFT fractionalized successfully! (Simulated)",
      });
      
      // Reset form
      setSelectedNFT(null);
      setFractionName('');
      setFractionSymbol('');
      setTotalShares('1000');
      setReservePrice('0.5');
    } catch (error) {
      console.error('Error fractionalizing NFT:', error);
      
      // Handle user rejection
      if (error.code === "ACTION_REJECTED") {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: "Transaction was rejected by user",
        }));
      } else {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: error.message || "Transaction failed",
        }));
      }
    }
  };
  
  // Propose buyout
  const handleProposeBuyout = async () => {
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    if (!buyoutAmount) {
      toast({
        title: "Error",
        description: "Please enter a buyout amount",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setTxModal({
        isOpen: true,
        title: "Propose Buyout",
        description: "Confirm the transaction in your wallet",
        status: "pending",
      });
      
      // Convert buyout amount to wei
      const buyoutAmountWei = ethers.parseEther(buyoutAmount);
      
      // Propose buyout
      const tx = await contracts.fractionalNFT.proposeBuyout({
        value: buyoutAmountWei
      });
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: "Buyout proposal submitted successfully!",
      }));
      
      // Update fractional NFT details
      const [
        highestBuyoutOffer,
        highestBuyoutBidder
      ] = await Promise.all([
        contracts.fractionalNFT.highestBuyoutOffer(),
        contracts.fractionalNFT.highestBuyoutBidder()
      ]);
      
      setFractionDetails(prev => ({
        ...prev,
        highestBuyoutOffer: ethers.formatEther(highestBuyoutOffer),
        highestBuyoutBidder
      }));
      
      // Reset form
      setBuyoutAmount('');
      
      toast({
        title: "Success",
        description: "Buyout proposal submitted successfully!",
      });
    } catch (error) {
      console.error('Error proposing buyout:', error);
      
      // Handle user rejection
      if (error.code === "ACTION_REJECTED") {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: "Transaction was rejected by user",
        }));
      } else {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: error.message || "Transaction failed",
        }));
      }
    }
  };
  
  // Execute buyout
  const handleExecuteBuyout = async () => {
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setTxModal({
        isOpen: true,
        title: "Execute Buyout",
        description: "Confirm the transaction in your wallet",
        status: "pending",
      });
      
      // Execute buyout
      const tx = await contracts.fractionalNFT.executeBuyout();
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: "Buyout executed successfully!",
      }));
      
      // Update fractional NFT details
      const buyoutEnabled = await contracts.fractionalNFT.buyoutEnabled();
      
      setFractionDetails(prev => ({
        ...prev,
        buyoutEnabled
      }));
      
      toast({
        title: "Success",
        description: "Buyout executed successfully!",
      });
    } catch (error) {
      console.error('Error executing buyout:', error);
      
      // Handle user rejection
      if (error.code === "ACTION_REJECTED") {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: "Transaction was rejected by user",
        }));
      } else {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: error.message || "Transaction failed",
        }));
      }
    }
  };
  
  // Claim buyout proceeds
  const handleClaimProceeds = async () => {
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setTxModal({
        isOpen: true,
        title: "Claim Buyout Proceeds",
        description: "Confirm the transaction in your wallet",
        status: "pending",
      });
      
      // Claim buyout proceeds
      const tx = await contracts.fractionalNFT.claimBuyoutProceeds();
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: "Buyout proceeds claimed successfully!",
      }));
      
      // Update user balance
      const userBalance = await contracts.fractionalNFT.balanceOf(account);
      
      setFractionDetails(prev => ({
        ...prev,
        userBalance: Number(userBalance)
      }));
      
      toast({
        title: "Success",
        description: "Buyout proceeds claimed successfully!",
      });
    } catch (error) {
      console.error('Error claiming buyout proceeds:', error);
      
      // Handle user rejection
      if (error.code === "ACTION_REJECTED") {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: "Transaction was rejected by user",
        }));
      } else {
        setTxModal(prev => ({
          ...prev,
          status: "error",
          errorMessage: error.message || "Transaction failed",
        }));
      }
    }
  };
  
  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Fractional NFTs</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Fractionalize NFT Form */}
        <Card>
          <CardHeader>
            <CardTitle>Fractionalize NFT</CardTitle>
            <CardDescription>
              Convert your NFT into tradable fractions
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleFractionalize} className="space-y-6">
              {/* NFT Selection */}
              <div className="space-y-2">
                <Label>Select NFT to Fractionalize</Label>
                {isLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : nfts.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-border rounded-lg">
                    <p className="text-muted-foreground">You don't own any NFTs</p>
                    <Button asChild className="mt-4">
                      <Link href="/mint">Mint an NFT</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {nfts.map((nft) => (
                      <div
                        key={`${nft.nftContract}-${nft.tokenId}`}
                        className={`border rounded-lg p-2 cursor-pointer transition-colors ${
                          selectedNFT && selectedNFT.nftContract === nft.nftContract && selectedNFT.tokenId === nft.tokenId
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => handleSelectNFT(nft.nftContract, nft.tokenId)}
                      >
                        <NFTCard
                          nftContract={nft.nftContract}
                          tokenId={nft.tokenId}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Fraction Details */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fractionName">Fraction Name</Label>
                  <Input
                    id="fractionName"
                    value={fractionName}
                    onChange={(e) => setFractionName(e.target.value)}
                    placeholder="Fraction of NFT #123"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="fractionSymbol">Fraction Symbol</Label>
                  <Input
                    id="fractionSymbol"
                    value={fractionSymbol}
                    onChange={(e) => setFractionSymbol(e.target.value)}
                    placeholder="FNFT"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="totalShares">Total Shares</Label>
                    <Input
                      id="totalShares"
                      type="number"
                      min="1"
                      value={totalShares}
                      onChange={(e) => setTotalShares(e.target.value)}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="reservePrice">Reserve Price (ETH)</Label>
                    <Input
                      id="reservePrice"
                      type="number"
                      step="0.001"
                      min="0"
                      value={reservePrice}
                      onChange={(e) => setReservePrice(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              
              <Button
                type="submit"
                className="w-full"
                disabled={!account || !selectedNFT || !isCorrectNetwork}
              >
                Fractionalize NFT
              </Button>
            </form>
          </CardContent>
        </Card>
        
        {/* Fractional NFT Details */}
        <Card>
          <CardHeader>
            <CardTitle>Fractional NFT Details</CardTitle>
            <CardDescription>
              View and manage your fractional NFT
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            {isFractionLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !fractionalNFT ? (
              <div className="text-center py-8 border border-dashed border-border rounded-lg">
                <p className="text-muted-foreground">No fractional NFT found</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* NFT Display */}
                <div className="flex justify-center">
                  <div className="w-48">
                    <NFTCard
                      nftContract={fractionalNFT.nftContract}
                      tokenId={fractionalNFT.tokenId}
                    />
                  </div>
                </div>
                
                {/* Fraction Details */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Name</Label>
                      <p className="font-medium">{fractionDetails.name}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Symbol</Label>
                      <p className="font-medium">{fractionDetails.symbol}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Total Shares</Label>
                      <p className="font-medium">{fractionDetails.totalShares}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Reserve Price</Label>
                      <p className="font-medium">{fractionDetails.reservePrice} ETH</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Your Balance</Label>
                      <p className="font-medium">{fractionDetails.userBalance}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Buyout Enabled</Label>
                      <p className="font-medium">{fractionDetails.buyoutEnabled ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Highest Buyout Offer</Label>
                      <p className="font-medium">{fractionDetails.highestBuyoutOffer} ETH</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Highest Bidder</Label>
                      <p className="font-medium truncate">
                        {fractionDetails.highestBuyoutBidder === ethers.ZeroAddress
                          ? 'None'
                          : `${fractionDetails.highestBuyoutBidder.substring(0, 6)}...${fractionDetails.highestBuyoutBidder.substring(fractionDetails.highestBuyoutBidder.length - 4)}`}
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Buyout Actions */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="buyoutAmount">Buyout Amount (ETH)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="buyoutAmount"
                        type="number"
                        step="0.001"
                        min={fractionDetails.highestBuyoutOffer}
                        value={buyoutAmount}
                        onChange={(e) => setBuyoutAmount(e.target.value)}
                        placeholder={`Min: ${fractionDetails.highestBuyoutOffer} ETH`}
                      />
                      <Button onClick={handleProposeBuyout} disabled={!account || !isCorrectNetwork}>
                        Propose Buyout
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    {fractionDetails.highestBuyoutBidder.toLowerCase() === account?.toLowerCase() && 
                     fractionDetails.userBalance > fractionDetails.totalShares / 2 && (
                      <Button 
                        className="flex-1" 
                        onClick={handleExecuteBuyout}
                        disabled={!account || !isCorrectNetwork}
                      >
                        Execute Buyout
                      </Button>
                    )}
                    
                    {fractionDetails.buyoutEnabled && fractionDetails.userBalance > 0 && (
                      <Button 
                        className="flex-1" 
                        variant="outline" 
                        onClick={handleClaimProceeds}
                        disabled={!account || !isCorrectNetwork}
                      >
                        Claim Proceeds
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <TransactionModal
        isOpen={txModal.isOpen}
        onClose={() => setTxModal(prev => ({ ...prev, isOpen: false }))}
        title={txModal.title}
        description={txModal.description}
        status={txModal.status}
        txHash={txModal.txHash}
        errorMessage={txModal.errorMessage}
      />
    </div>
  );
}
