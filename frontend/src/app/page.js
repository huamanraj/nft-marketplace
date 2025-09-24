'use client';

import { useWeb3 } from '@/context/Web3Context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import NFTCard from '@/components/nft/NFTCard';

export default function Home() {
  const { contracts, account, isCorrectNetwork, connectWallet } = useWeb3();
  const [featuredNFTs, setFeaturedNFTs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Fetch featured NFTs
  useEffect(() => {
    const fetchFeaturedNFTs = async () => {
      if (!contracts.sampleCollection) {
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        
        // In a production app, we'd fetch the most recent or popular NFTs
        // For now, we'll use a simple approach to query the sample collection
        const sampleCollectionAddress = contracts.sampleCollection.target;
        
        // We'll check the first 4 token IDs
        const nfts = [];
        
        for (let i = 1; i <= 4; i++) {
          try {
            // Check if this token exists
            const owner = await contracts.sampleCollection.ownerOf(i).catch(() => null);
            
            if (owner) {
              nfts.push({
                nftContract: sampleCollectionAddress,
                tokenId: i
              });
            }
          } catch (error) {
            // Token doesn't exist or error fetching owner
            console.log(`Token ID ${i} not found or error: ${error.message}`);
          }
        }
        
        // If we have no NFTs, let's add sample NFTs for demonstration
        if (nfts.length === 0) {
          for (let i = 1; i <= 4; i++) {
            nfts.push({
              nftContract: sampleCollectionAddress,
              tokenId: i
            });
          }
        }
        
        setFeaturedNFTs(nfts);
      } catch (error) {
        console.error('Error fetching featured NFTs:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchFeaturedNFTs();
  }, [contracts.sampleCollection]);
  
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section
        className="relative text-center min-h-[60vh] flex items-center justify-center bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://img.freepik.com/free-photo/bigfoot-represented-neon-glow_23-2151322906.jpg?t=st=1758693502~exp=1758697102~hmac=48ab703d9a2d0916b9f886a0fa5e608a42b83bd2b49e7d7a8d0c750f20519b06&w=2000')",
        }}
      >
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 px-4 py-16">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 text-white">
            NFT Marketplace on Sepolia
          </h1>
          <p className="text-xl max-w-2xl mx-auto mb-8 text-white/90">
            Buy, sell, and fractionalize unique digital assets on the Ethereum Sepolia testnet
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Button size="lg" asChild>
              <Link href="/marketplace">Explore Marketplace</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/mint">Create NFT</Link>
            </Button>
          </div>
        </div>
      </section>
      
      {/* Featured NFTs */}
      <section>
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold">Featured NFTs</h2>
          <Button variant="outline" asChild>
            <Link href="/marketplace">View All</Link>
          </Button>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featuredNFTs.map((nft) => (
              <NFTCard
                key={`${nft.nftContract}-${nft.tokenId}`}
                nftContract={nft.nftContract}
                tokenId={nft.tokenId}
              />
            ))}
          </div>
        )}
      </section>
      
      {/* Features Section */}
      <section className="py-12">
        <h2 className="text-3xl font-bold mb-8 text-center">Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>NFT Marketplace</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Buy and sell NFTs with ease. Our marketplace supports ERC-721 tokens on the Sepolia testnet.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" asChild className="w-full">
                <Link href="/marketplace">Explore</Link>
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Create Collections</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Deploy your own NFT collections with custom parameters. Set max supply, mint price, and more.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" asChild className="w-full">
                <Link href="/create-collection">Create</Link>
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Fractional NFTs</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Split NFT ownership into tradable fractions. Make expensive NFTs accessible to everyone.</p>
            </CardContent>
            <CardFooter>
              <Button variant="outline" asChild className="w-full">
                <Link href="/fractions">Fractionalize</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-12 bg-muted rounded-lg p-8 text-center">
        <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Connect your wallet to the Sepolia testnet and start exploring the world of NFTs
        </p>
        <Button size="lg" onClick={account ? () => {} : connectWallet}>
          {account ? 'Wallet Connected' : 'Connect Wallet'}
        </Button>
      </section>
    </div>
  );
}
