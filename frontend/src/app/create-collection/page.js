'use client';

import { useState } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Upload } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import { uploadFileToPinata, uploadJSONToPinata } from '@/services/pinata';
import { ethers } from 'ethers';

export default function CreateCollection() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  // Form state
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [maxSupply, setMaxSupply] = useState(1000);
  const [mintPrice, setMintPrice] = useState('0.01');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  // Handle file selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };
  
  // Create collection
  const handleCreateCollection = async (e) => {
    e.preventDefault();
    
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    if (!name || !symbol || !maxSupply || !mintPrice) {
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
        title: "Create NFT Collection",
        description: "Uploading collection logo to IPFS...",
        status: "pending",
      });
      
      setIsUploading(true);
      
      // Upload logo to IPFS if provided
      let logoIpfsUrl = '';
      if (logoFile) {
        const logoUploadResult = await uploadFileToPinata(logoFile);
        if (!logoUploadResult.success) {
          throw new Error("Failed to upload logo to IPFS");
        }
        logoIpfsUrl = logoUploadResult.ipfsUrl;
      }
      
      // Create collection metadata
      const collectionMetadata = {
        name,
        symbol,
        description: `A collection of NFTs called ${name}`,
        image: logoIpfsUrl,
        external_link: '',
        seller_fee_basis_points: 0,
        fee_recipient: ''
      };
      
      // Upload metadata to IPFS
      const metadataUploadResult = await uploadJSONToPinata(collectionMetadata, `${name}-metadata`);
      if (!metadataUploadResult.success) {
        throw new Error("Failed to upload collection metadata to IPFS");
      }
      
      setTxModal(prev => ({
        ...prev,
        description: "Confirm the transaction in your wallet",
      }));
      
      // Calculate deployment fee and mint price in wei
      const deploymentFee = await contracts.collectionFactory.deploymentFee();
      const mintPriceWei = ethers.parseEther(mintPrice);
      
      // Create collection contract
      const tx = await contracts.collectionFactory.createCollection(
        name,
        symbol,
        maxSupply,
        mintPriceWei,
        { value: deploymentFee }
      );
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      // Get the collection address from the event logs
      const collectionDeployedEvent = receipt.logs
        .filter(log => log.topics[0] === ethers.id("CollectionDeployed(address,address,string,string)"))
        .map(log => contracts.collectionFactory.interface.parseLog(log))[0];
      
      const collectionAddress = collectionDeployedEvent.args.collection;
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: `Collection created at address: ${collectionAddress}`,
      }));
      
      // Reset form
      setName('');
      setSymbol('');
      setMaxSupply(1000);
      setMintPrice('0.01');
      setLogoFile(null);
      setLogoPreview('');
      
      toast({
        title: "Success",
        description: "NFT Collection created successfully!",
      });
    } catch (error) {
      console.error('Error creating collection:', error);
      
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
    } finally {
      setIsUploading(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Create NFT Collection</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Collection Details</CardTitle>
          <CardDescription>
            Create your own NFT collection on Sepolia testnet
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleCreateCollection} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Collection Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Awesome NFTs"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="symbol">Collection Symbol</Label>
              <Input
                id="symbol"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="AWESOME"
                required
              />
              <p className="text-sm text-muted-foreground">
                A short symbol, like ETH or BTC (2-5 characters recommended)
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxSupply">Max Supply</Label>
                <Input
                  id="maxSupply"
                  type="number"
                  min="1"
                  value={maxSupply}
                  onChange={(e) => setMaxSupply(parseInt(e.target.value))}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="mintPrice">Mint Price (ETH)</Label>
                <Input
                  id="mintPrice"
                  type="number"
                  step="0.001"
                  min="0"
                  value={mintPrice}
                  onChange={(e) => setMintPrice(e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="logo">Collection Logo</Label>
              <div className="flex items-center gap-4">
                <div className="border border-dashed border-border rounded-lg p-4 w-full">
                  <input
                    id="logo"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <label
                    htmlFor="logo"
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    {logoPreview ? (
                      <div className="relative w-32 h-32 mb-2">
                        <img
                          src={logoPreview}
                          alt="Logo preview"
                          className="w-full h-full object-cover rounded-lg"
                        />
                      </div>
                    ) : (
                      <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center mb-2">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {logoPreview ? "Change logo" : "Upload logo"}
                    </span>
                  </label>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Recommended: 350x350px, max 5MB, JPG, PNG, or GIF
              </p>
            </div>
            
            <Button
              type="submit"
              className="w-full"
              disabled={!account || isUploading || !isCorrectNetwork}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Create Collection'
              )}
            </Button>
          </form>
        </CardContent>
        
        <CardFooter className="flex flex-col text-sm text-muted-foreground">
          <p>
            Note: Creating a collection requires a deployment fee of 0.01 ETH on Sepolia.
          </p>
        </CardFooter>
      </Card>
      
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
