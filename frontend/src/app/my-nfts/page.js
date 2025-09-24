'use client';

import { useState, useEffect } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import NFTCard from '@/components/nft/NFTCard';
import TransactionModal from '@/components/ui/transaction-modal';
import { ethers } from 'ethers';
import Link from 'next/link';

export default function MyNFTs() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  const [nfts, setNfts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listingPrice, setListingPrice] = useState('0.1');
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  // Listing modal state
  const [listingModal, setListingModal] = useState({
    isOpen: false,
    nftContract: null,
    tokenId: null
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
  
  // List NFT for sale
  const handleListNFT = async (nftContract, tokenId) => {
    setListingModal({
      isOpen: true,
      nftContract,
      tokenId
    });
  };
  
  // Submit listing
  const submitListing = async () => {
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    const { nftContract, tokenId } = listingModal;
    
    try {
      setListingModal({ isOpen: false, nftContract: null, tokenId: null });
      
      setTxModal({
        isOpen: true,
        title: "List NFT for Sale",
        description: "Approving NFT for marketplace...",
        status: "pending",
      });
      
      // First, approve the marketplace to transfer the NFT
      const nftContractInstance = new ethers.Contract(
        nftContract,
        ['function approve(address to, uint256 tokenId) public'],
        contracts.marketplace.runner.provider.getSigner()
      );
      
      const approveTx = await nftContractInstance.approve(contracts.marketplace.target, tokenId);
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: approveTx.hash,
        description: "Approving NFT for marketplace...",
      }));
      
      // Wait for approval confirmation
      await approveTx.wait();
      
      setTxModal(prev => ({
        ...prev,
        description: "Listing NFT for sale...",
        status: "pending",
      }));
      
      // Now list the NFT
      const priceInWei = ethers.parseEther(listingPrice);
      const listTx = await contracts.marketplace.listItem(nftContract, tokenId, priceInWei);
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: listTx.hash,
      }));
      
      // Wait for listing confirmation
      const receipt = await listTx.wait();
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: "NFT listed successfully!",
      }));
      
      // Remove the NFT from the list
      setNfts(prevNfts => 
        prevNfts.filter(nft => 
          !(nft.nftContract === nftContract && nft.tokenId.toString() === tokenId.toString())
        )
      );
      
      toast({
        title: "Success",
        description: "NFT listed for sale!",
      });
    } catch (error) {
      console.error('Error listing NFT:', error);
      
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My NFTs</h1>
        <Button asChild>
          <Link href="/mint">
            Mint New NFT
          </Link>
        </Button>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : !account ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">Connect your wallet to view your NFTs</p>
          <Button onClick={() => window.scrollTo(0, 0)}>Connect Wallet</Button>
        </div>
      ) : nfts.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">You don't own any NFTs yet</p>
          <Button asChild>
            <Link href="/mint">Mint Your First NFT</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {nfts.map((nft) => (
            <NFTCard
              key={`${nft.nftContract}-${nft.tokenId}`}
              nftContract={nft.nftContract}
              tokenId={nft.tokenId}
              onList={handleListNFT}
            />
          ))}
        </div>
      )}
      
      {/* Listing Modal */}
      {listingModal.isOpen && (
        <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg shadow-lg max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">List NFT for Sale</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Price (ETH)</label>
                <Input
                  type="number"
                  step="0.001"
                  min="0"
                  value={listingPrice}
                  onChange={(e) => setListingPrice(e.target.value)}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setListingModal({ isOpen: false, nftContract: null, tokenId: null })}
                >
                  Cancel
                </Button>
                <Button onClick={submitListing}>List for Sale</Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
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
