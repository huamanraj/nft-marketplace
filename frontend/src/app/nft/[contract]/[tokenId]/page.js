'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, ArrowLeft, ExternalLink, Copy, Check, Heart, Share2 } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import { ethers } from 'ethers';
import Image from 'next/image';
import { fetchMetadataFromIPFS, getIPFSGatewayURL } from '@/services/pinata';

export default function NFTDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  const [nftData, setNftData] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isListing, setIsListing] = useState(false);
  const [listingPrice, setListingPrice] = useState('');
  const [copied, setCopied] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  const contractAddress = params.contract;
  const tokenId = params.tokenId;
  
  // Fetch NFT data
  useEffect(() => {
    const fetchNFTData = async () => {
      if (!contracts.sampleCollection) {
        setIsLoading(false);
        return;
      }
      
      try {
        setIsLoading(true);
        
        // Create NFT contract instance
        const nftContract = new ethers.Contract(
          contractAddress,
          [
            'function ownerOf(uint256 tokenId) view returns (address)',
            'function tokenURI(uint256 tokenId) view returns (string)',
            'function name() view returns (string)',
            'function symbol() view returns (string)',
            'function getApproved(uint256 tokenId) view returns (address)',
            'function isApprovedForAll(address owner, address operator) view returns (bool)'
          ],
          contracts.sampleCollection.runner.provider
        );
        
        // Fetch basic NFT data
        const [owner, tokenURI, name, symbol] = await Promise.all([
          nftContract.ownerOf(tokenId),
          nftContract.tokenURI(tokenId),
          nftContract.name(),
          nftContract.symbol()
        ]);
        
        setNftData({
          contract: contractAddress,
          tokenId: tokenId,
          owner,
          tokenURI,
          name,
          symbol
        });
        
        // Fetch metadata from IPFS via gateway
        if (tokenURI) {
          try {
            const result = await fetchMetadataFromIPFS(tokenURI);
            if (result.success) {
              setMetadata(result.metadata);
            }
          } catch (error) {
            console.error('Error fetching metadata:', error);
          }
        }
        
      } catch (error) {
        console.error('Error fetching NFT data:', error);
        toast({
          title: "Error",
          description: "Failed to fetch NFT data: " + error.message,
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchNFTData();
  }, [contractAddress, tokenId, contracts.sampleCollection, toast]);
  
  // Check if NFT is listed in marketplace
  useEffect(() => {
    const checkListing = async () => {
      if (!contracts.marketplace || !nftData) return;
      
      try {
        const listing = await contracts.marketplace.listings(contractAddress, tokenId);
        if (listing && listing.active) {
          setIsListing(true);
          setListingPrice(ethers.formatEther(listing.price));
        }
      } catch (error) {
        console.log('NFT not listed in marketplace');
      }
    };
    
    checkListing();
  }, [contracts.marketplace, nftData, contractAddress, tokenId]);
  
  // Copy to clipboard
  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({
        title: "Copied",
        description: "Address copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };
  
  // Buy NFT
  const handleBuyNFT = async () => {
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
      
      const price = ethers.parseEther(listingPrice);
      const tx = await contracts.marketplace.buyItem(contractAddress, tokenId, { 
        value: price 
      });
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        setTxModal(prev => ({
          ...prev,
          status: "success",
        }));
        
        setIsListing(false);
        setListingPrice('');
        
        toast({
          title: "Success",
          description: "NFT purchased successfully!",
        });
      } else {
        throw new Error("Transaction failed");
      }
    } catch (error) {
      console.error('Error buying NFT:', error);
      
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
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!nftData) {
    return (
      <div className="text-center py-20">
        <h1 className="text-2xl font-bold mb-4">NFT Not Found</h1>
        <p className="text-muted-foreground mb-6">The NFT you're looking for doesn't exist or has been moved.</p>
        <Button onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
      </div>
    );
  }
  
  const imageSrc = metadata?.image ? getIPFSGatewayURL(metadata.image) : '';
  
  return (
    <div className="max-w-6xl mx-auto">
      {/* Back Button */}
      <Button variant="ghost" onClick={() => router.back()} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* NFT Image */}
        <div className="space-y-4">
          <div className="aspect-square rounded-lg overflow-hidden bg-muted relative">
            {imageSrc && !imageError ? (
              <Image
                src={imageSrc}
                alt={metadata?.name || `NFT #${tokenId}`}
                fill
                className="object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="text-4xl mb-2">🖼️</div>
                  <p className="text-muted-foreground">No image available</p>
                </div>
              </div>
            )}
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1">
              <Heart className="mr-2 h-4 w-4" />
              Like
            </Button>
            <Button variant="outline" size="sm" className="flex-1">
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            {account?.toLowerCase() === nftData.owner.toLowerCase() && (
              <Button 
                variant="destructive" 
                size="sm" 
                className="flex-1"
                onClick={async () => {
                  if (!isCorrectNetwork) {
                    toast({ title: 'Error', description: 'Switch to Sepolia', variant: 'destructive' });
                    return;
                  }
                  try {
                    setTxModal({ isOpen: true, title: 'Burn NFT', description: 'Confirm burn in your wallet', status: 'pending' });
                    const abi = ['function burn(uint256 tokenId)'];
                    const contract = new ethers.Contract(contractAddress, abi, contracts.sampleCollection.runner);
                    const tx = await contract.burn(tokenId);
                    setTxModal((p) => ({ ...p, status: 'confirming', txHash: tx.hash }));
                    const rc = await tx.wait();
                    if (rc?.status !== 1) throw new Error('Burn failed');
                    setTxModal((p) => ({ ...p, status: 'success', description: 'NFT burned successfully' }));
                  } catch (err) {
                    setTxModal((p) => ({ ...p, status: 'error', errorMessage: err.message || 'Burn failed' }));
                  }
                }}
              >
                Burn
              </Button>
            )}
          </div>
        </div>
        
        {/* NFT Details */}
        <div className="space-y-6">
          {/* Header */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">{nftData.symbol}</Badge>
              <span className="text-sm text-muted-foreground">#{tokenId}</span>
            </div>
            <h1 className="text-3xl font-bold mb-2">
              {metadata?.name || `${nftData.name} #${tokenId}`}
            </h1>
            <p className="text-muted-foreground">
              {metadata?.description || 'No description available'}
            </p>
          </div>
          
          {/* Owner Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Owner</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium">
                      {nftData.owner.substring(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-mono text-sm">
                    {nftData.owner.substring(0, 6)}...{nftData.owner.substring(nftData.owner.length - 4)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(nftData.owner)}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Contract Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contract</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">
                    {contractAddress.substring(0, 6)}...{contractAddress.substring(contractAddress.length - 4)}
                  </span>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(contractAddress)}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`https://sepolia.etherscan.io/address/${contractAddress}`, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Attributes */}
          {metadata?.attributes && metadata.attributes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Attributes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {metadata.attributes.map((attr, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="text-xs text-muted-foreground mb-1">
                        {attr.trait_type}
                      </div>
                      <div className="font-medium text-sm">
                        {attr.value}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Buy Section */}
          {isListing && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Price</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-4">
                  {listingPrice} ETH
                </div>
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleBuyNFT}
                  disabled={!account || !isCorrectNetwork || account.toLowerCase() === nftData.owner.toLowerCase()}
                >
                  {account?.toLowerCase() === nftData.owner.toLowerCase() 
                    ? "You own this NFT" 
                    : "Buy Now"
                  }
                </Button>
                {account?.toLowerCase() === nftData.owner.toLowerCase() && (
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    You cannot buy your own NFT
                  </p>
                )}
              </CardContent>
            </Card>
          )}
          
          {!isListing && account?.toLowerCase() === nftData.owner.toLowerCase() && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">List for Sale</CardTitle>
                <CardDescription>
                  List this NFT on the marketplace
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={() => router.push(`/my-nfts?list=${contractAddress}/${tokenId}`)}
                >
                  List on Marketplace
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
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
