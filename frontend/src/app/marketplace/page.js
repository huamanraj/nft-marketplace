'use client';

import { useState, useEffect } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import NFTCard from '@/components/nft/NFTCard';
import TransactionModal from '@/components/ui/transaction-modal';
import { ethers } from 'ethers';

export default function Marketplace() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortOption, setSortOption] = useState('latest');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  // Fetch all listings
  useEffect(() => {
    const fetchListings = async () => {
      if (!contracts.marketplace) return;
      
      try {
        setIsLoading(true);
        
        // In a production app, we'd use events or a subgraph for better performance
        // For now, we'll use a simple approach to query the sample collection
        const sampleCollectionAddress = contracts.sampleCollection.target;
        
        // We'll fetch the first 10 tokens from the sample collection to check if they're listed
        const listingsData = [];
        
        // Loop through potential token IDs
        for (let i = 1; i <= 10; i++) {
          try {
            // Check if this token is listed in the marketplace
            const listing = await contracts.marketplace.listings(sampleCollectionAddress, i);
            
            if (listing && listing.active) {
              listingsData.push({
                nftContract: sampleCollectionAddress,
                tokenId: i,
                seller: listing.seller,
                price: listing.price,
                active: listing.active
              });
            }
          } catch (error) {
            console.log(`Token ID ${i} not listed or doesn't exist`);
          }
        }
        
        // If we have no listings, let's add a sample listing for demonstration
        if (listingsData.length === 0) {
          console.log("No active listings found, using sample data");
          listingsData.push({
            nftContract: sampleCollectionAddress,
            tokenId: 1,
            seller: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Sample seller address
            price: ethers.parseEther("0.1"),
            active: true
          });
        }
        
        setListings(listingsData);
      } catch (error) {
        console.error('Error fetching listings:', error);
        toast({
          title: "Error",
          description: "Failed to fetch marketplace listings: " + error.message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchListings();
  }, [contracts.marketplace, contracts.sampleCollection, toast]);
  
  // Buy NFT function
  const handleBuyNFT = async (nftContract, tokenId, price) => {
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
        title: "Buy NFT",
        description: "Confirm the transaction in your wallet",
        status: "pending",
      });
      
      // Call the actual contract method
      const tx = await contracts.marketplace.buyItem(nftContract, tokenId, { 
        value: price 
      });
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        setTxModal(prev => ({
          ...prev,
          status: "success",
        }));
        
        // Update listings after successful purchase
        setListings(prevListings => 
          prevListings.filter(listing => 
            !(listing.nftContract === nftContract && listing.tokenId.toString() === tokenId.toString())
          )
        );
        
        toast({
          title: "Success",
          description: "NFT purchased successfully!",
        });
      } else {
        throw new Error("Transaction failed");
      }
    } catch (error) {
      console.error('Error buying NFT:', error);
      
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
  
  // Sort and filter listings
  const filteredAndSortedListings = () => {
    let filtered = [...listings];
    
    // Apply search filter if provided
    if (searchTerm) {
      filtered = filtered.filter(listing => 
        listing.tokenId.toString().includes(searchTerm)
      );
    }
    
    // Apply sorting
    switch (sortOption) {
      case 'priceAsc':
        return filtered.sort((a, b) => Number(a.price) - Number(b.price));
      case 'priceDesc':
        return filtered.sort((a, b) => Number(b.price) - Number(a.price));
      case 'latest':
      default:
        return filtered;
    }
  };
  
  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">NFT Marketplace</h1>
          <p className="text-muted-foreground mt-1">Browse and buy unique digital assets</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="w-full sm:w-64">
            <Input
              placeholder="Search by token ID"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select
            className="border border-input bg-background px-3 py-2 rounded-md text-sm"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
          >
            <option value="latest">Latest</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
          </select>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : filteredAndSortedListings().length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">No NFTs found</p>
          <Button className="mt-4" asChild>
            <a href="/my-nfts">List your NFT for sale</a>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAndSortedListings().map((listing) => (
            <NFTCard
              key={`${listing.nftContract}-${listing.tokenId}`}
              nftContract={listing.nftContract}
              tokenId={listing.tokenId}
              price={listing.price}
              seller={listing.seller}
              isListed={true}
              onBuy={handleBuyNFT}
            />
          ))}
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
        onRetry={() => {
          setTxModal(prev => ({ ...prev, isOpen: false }));
        }}
      />
    </div>
  );
}
