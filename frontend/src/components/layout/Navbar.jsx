"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useWeb3 } from '@/context/Web3Context';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Menu, X, Wallet, Network } from 'lucide-react';

export default function Navbar() {
  const { account, balance, connectWallet, disconnectWallet, isConnecting, isCorrectNetwork, switchToSepolia, isInitialized } = useWeb3();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Fix hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);
  
  // Show warning if not on Sepolia network
  useEffect(() => {
    if (mounted && account && !isCorrectNetwork) {
      toast({
        title: "Wrong Network",
        description: "Please switch to Sepolia Test Network",
        variant: "destructive",
        action: (
          <Button variant="outline" onClick={switchToSepolia}>
            Switch Network
          </Button>
        ),
      });
    }
  }, [account, isCorrectNetwork, mounted, switchToSepolia, toast]);
  
  // Format account address for display
  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };
  
  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur-md sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group">
            <Image
              src="https://img-cdn.magiceden.dev/autoquality:size:1024000:20:80/f:webp/rs:fill:640:640:0:0/plain/https%3A%2F%2Fmedia.cdn.magiceden.dev%2Flaunchpad%2F%2Fcabcc87a-0451-4b17-b8b2-61855356fdb9"
              alt="Logo"
              width={32}
              height={32}
              className="rounded-lg"
              priority
            />
            <div className="font-bold text-xl bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              NFT Marketplace
            </div>
          </Link>
          
          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-8">
            <Link 
              href="/marketplace" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              Marketplace
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/my-nfts" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              My NFTs
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/my-collections" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              My Collections
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/create-collection" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              Create Collection
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/airdrop" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              Airdrop
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/fractions" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              Fractions
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
            <Link 
              href="/burn" 
              className="text-sm font-medium hover:text-primary transition-colors relative group"
            >
              Burn
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full"></span>
            </Link>
          </div>
          
          {/* Wallet Connection */}
          <div className="flex items-center space-x-3">
            {mounted && isInitialized && account ? (
              <div className="flex items-center space-x-3">
                {/* Network Status */}
                <div className="hidden md:flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${isCorrectNetwork ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-xs text-muted-foreground">
                    {isCorrectNetwork ? 'Sepolia' : 'Wrong Network'}
                  </span>
                </div>
                
                {/* Balance */}
                <div className="hidden md:flex items-center space-x-2 bg-secondary/50 px-3 py-1.5 rounded-lg">
                  <Wallet className="h-3 w-3 text-muted-foreground" />
                  <span className="text-sm font-medium">{parseFloat(balance).toFixed(4)} ETH</span>
                </div>
                
                {/* Address */}
                <div className="flex items-center space-x-2 bg-secondary px-3 py-1.5 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-mono">{formatAddress(account)}</span>
                </div>
                
                <Button variant="outline" size="sm" onClick={disconnectWallet}>
                  Disconnect
                </Button>
              </div>
            ) : mounted && isInitialized ? (
              <Button 
                onClick={connectWallet} 
                disabled={isConnecting}
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Wallet className="mr-2 h-4 w-4" />
                    Connect Wallet
                  </>
                )}
              </Button>
            ) : (
              <div className="w-32 h-10 bg-muted animate-pulse rounded-md"></div>
            )}
            
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        
        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-md">
            <div className="px-2 pt-2 pb-3 space-y-1">
              <Link
                href="/marketplace"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Marketplace
              </Link>
              <Link
                href="/my-nfts"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                My NFTs
              </Link>
              <Link
                href="/my-collections"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                My Collections
              </Link>
              <Link
                href="/create-collection"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Create Collection
              </Link>
              <Link
                href="/airdrop"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Airdrop
              </Link>
              <Link
                href="/fractions"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Fractions
              </Link>
              <Link
                href="/burn"
                className="block px-3 py-2 text-sm font-medium hover:text-primary transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Burn
              </Link>
              
              {/* Mobile Wallet Info */}
              {mounted && isInitialized && account && (
                <div className="border-t border-border pt-3 mt-3">
                  <div className="px-3 py-2">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className={`w-2 h-2 rounded-full ${isCorrectNetwork ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className="text-xs text-muted-foreground">
                        {isCorrectNetwork ? 'Sepolia Network' : 'Wrong Network'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 mb-2">
                      <Wallet className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm font-medium">{parseFloat(balance).toFixed(4)} ETH</span>
                    </div>
                    <div className="text-sm font-mono text-muted-foreground">
                      {formatAddress(account)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
