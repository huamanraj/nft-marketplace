'use client';

import { useState, useEffect } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Plus } from 'lucide-react';
import Link from 'next/link';
import { ethers } from 'ethers';

export default function MyCollections() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Fetch user's collections
  useEffect(() => {
    const fetchCollections = async () => {
      if (!contracts.collectionFactory || !account) {
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        
        // Get user's collections from the factory contract
        const userCollections = await contracts.collectionFactory.getUserCollections(account);
        
        // Fetch collection details
        const collectionsData = await Promise.all(
          userCollections.map(async (address) => {
            try {
              // Create contract instance for this collection
              const collectionContract = new ethers.Contract(
                address,
                [
                  'function name() view returns (string)',
                  'function symbol() view returns (string)',
                  'function maxSupply() view returns (uint256)',
                  'function mintPrice() view returns (uint256)'
                ],
                contracts.collectionFactory.runner
              );
              
              // Fetch collection details
              const [name, symbol, maxSupply, mintPrice] = await Promise.all([
                collectionContract.name(),
                collectionContract.symbol(),
                collectionContract.maxSupply(),
                collectionContract.mintPrice()
              ]);
              
              return {
                address,
                name,
                symbol,
                maxSupply: Number(maxSupply),
                mintPrice: ethers.formatEther(mintPrice)
              };
            } catch (error) {
              console.error(`Error fetching collection details for ${address}:`, error);
              return {
                address,
                name: 'Unknown Collection',
                symbol: '???',
                maxSupply: 0,
                mintPrice: '0'
              };
            }
          })
        );
        
        setCollections(collectionsData);
      } catch (error) {
        console.error('Error fetching collections:', error);
        toast({
          title: "Error",
          description: "Failed to fetch your collections",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCollections();
  }, [contracts.collectionFactory, account, toast]);
  
  // Render collection card
  const renderCollectionCard = (collection) => (
    <Card key={collection.address} className="overflow-hidden">
      <CardHeader>
        <CardTitle className="truncate">{collection.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Symbol</span>
            <span className="font-medium">{collection.symbol}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Max Supply</span>
            <span className="font-medium">{collection.maxSupply.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Mint Price</span>
            <span className="font-medium">{collection.mintPrice} ETH</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Address</span>
            <a 
              href={`https://sepolia.etherscan.io/address/${collection.address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline truncate max-w-[180px]"
            >
              {collection.address}
            </a>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link href={`/collection/${collection.address}`}>
            View Collection
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
  
  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Collections</h1>
        <Button asChild>
          <Link href="/create-collection">
            <Plus className="mr-2 h-4 w-4" />
            Create Collection
          </Link>
        </Button>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      ) : !account ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">Connect your wallet to view your collections</p>
          <Button onClick={() => window.scrollTo(0, 0)}>Connect Wallet</Button>
        </div>
      ) : collections.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">You haven't created any collections yet</p>
          <Button asChild>
            <Link href="/create-collection">Create Your First Collection</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {collections.map(renderCollectionCard)}
        </div>
      )}
    </div>
  );
}
