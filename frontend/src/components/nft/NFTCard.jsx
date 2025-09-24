import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ethers } from 'ethers';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchMetadataFromIPFS, getIPFSGatewayURL } from '@/services/pinata';
import { useWeb3 } from '@/context/Web3Context';

export default function NFTCard({ 
  nftContract, 
  tokenId, 
  price = null, 
  seller = null, 
  isListed = false,
  onBuy = null,
  onList = null,
  onCancel = null
}) {
  const { account, provider } = useWeb3();
  const [metadata, setMetadata] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  
  // Fetch NFT metadata
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        setIsLoading(true);
        
        // Get token URI from contract using app provider when available
        const readProvider = provider || ethers.getDefaultProvider('sepolia');
        const contract = new ethers.Contract(
          nftContract,
          ['function tokenURI(uint256) view returns (string)'],
          readProvider
        );
        
        const tokenURI = await contract.tokenURI(tokenId);
        const result = await fetchMetadataFromIPFS(tokenURI);
        
        if (result.success) {
          setMetadata(result.metadata);
        }
      } catch (error) {
        console.error('Error fetching NFT metadata:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    if (nftContract && tokenId) {
      fetchMetadata();
    }
  }, [nftContract, tokenId, provider]);
  
  // Format price from wei to ETH
  const formatPrice = (priceWei) => {
    if (!priceWei) return null;
    return parseFloat(ethers.formatEther(priceWei)).toFixed(4);
  };
  
  // Handle image error
  const handleImageError = () => {
    setImageError(true);
  };
  
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <Link href={`/nft/${nftContract}/${tokenId}`}>
        <div className="aspect-square relative overflow-hidden">
          {isLoading ? (
            <Skeleton className="w-full h-full" />
          ) : imageError || !metadata?.image ? (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <span className="text-muted-foreground">No Image</span>
            </div>
          ) : (
            <Image
              src={getIPFSGatewayURL(metadata.image)}
              alt={metadata?.name || `NFT #${tokenId}`}
              fill
              className="object-cover"
              onError={handleImageError}
            />
          )}
        </div>
      </Link>
      
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-base truncate">
          {isLoading ? (
            <Skeleton className="h-6 w-full" />
          ) : (
            metadata?.name || `NFT #${tokenId}`
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 pb-2">
        {isLoading ? (
          <Skeleton className="h-4 w-3/4" />
        ) : (
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground truncate">
              {metadata?.description ? (
                <span className="truncate block">{metadata.description}</span>
              ) : (
                'No description'
              )}
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="p-4 pt-2 flex flex-col space-y-2">
        {isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <>
            {price && (
              <div className="w-full flex justify-between items-center">
                <span className="text-sm font-medium">Price:</span>
                <span className="font-bold">{formatPrice(price)} ETH</span>
              </div>
            )}
            
            {isListed && onBuy && seller !== account && (
              <Button 
                className="w-full" 
                onClick={() => onBuy(nftContract, tokenId, price)}
              >
                Buy Now
              </Button>
            )}
            
            {!isListed && onList && (
              <Button 
                className="w-full" 
                variant="outline" 
                onClick={() => onList(nftContract, tokenId)}
              >
                List for Sale
              </Button>
            )}
            
            {isListed && onCancel && seller === account && (
              <Button 
                className="w-full" 
                variant="outline" 
                onClick={() => onCancel(nftContract, tokenId)}
              >
                Cancel Listing
              </Button>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
