'use client';

import { useState } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Plus, Upload, X } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import { uploadFileToPinata, uploadJSONToPinata, generateNFTMetadata } from '@/services/pinata';
import { ethers } from 'ethers';

export default function MintNFT() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [attributes, setAttributes] = useState([{ trait_type: '', value: '' }]);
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
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };
  
  // Handle attribute changes
  const handleAttributeChange = (index, field, value) => {
    const newAttributes = [...attributes];
    newAttributes[index][field] = value;
    setAttributes(newAttributes);
  };
  
  // Add new attribute
  const addAttribute = () => {
    setAttributes([...attributes, { trait_type: '', value: '' }]);
  };
  
  // Remove attribute
  const removeAttribute = (index) => {
    const newAttributes = [...attributes];
    newAttributes.splice(index, 1);
    setAttributes(newAttributes);
  };
  
  // Mint NFT
  const handleMintNFT = async (e) => {
    e.preventDefault();
    
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    if (!name || !description || !imageFile) {
      toast({
        title: "Error",
        description: "Please fill in all required fields and upload an image",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setTxModal({
        isOpen: true,
        title: "Mint NFT",
        description: "Uploading image to IPFS...",
        status: "pending",
      });
      
      setIsUploading(true);
      
      // Upload image to IPFS
      const imageUploadResult = await uploadFileToPinata(imageFile);
      if (!imageUploadResult.success) {
        throw new Error("Failed to upload image to IPFS");
      }
      
      setTxModal(prev => ({
        ...prev,
        description: "Creating metadata...",
      }));
      
      // Filter out empty attributes
      const filteredAttributes = attributes.filter(attr => 
        attr.trait_type.trim() !== '' && attr.value.trim() !== ''
      );
      
      // Generate NFT metadata
      const metadata = generateNFTMetadata(
        name,
        description,
        imageUploadResult.ipfsUrl,
        filteredAttributes
      );
      
      // Upload metadata to IPFS
      const metadataUploadResult = await uploadJSONToPinata(metadata, `${name}-metadata`);
      if (!metadataUploadResult.success) {
        throw new Error("Failed to upload metadata to IPFS");
      }
      
      setTxModal(prev => ({
        ...prev,
        description: "Confirm the transaction in your wallet",
      }));
      
      // Get mint price from the contract
      const mintPrice = await contracts.sampleCollection.mintPrice();
      
      // Mint NFT
      const tx = await contracts.sampleCollection.mint(
        account,
        metadataUploadResult.ipfsUrl,
        { value: mintPrice }
      );
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: tx.hash,
      }));
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      // Get the token ID from the event logs
      const tokenMintedEvent = receipt.logs
        .filter(log => log.topics[0] === ethers.id("TokenMinted(address,uint256,string)"))
        .map(log => contracts.sampleCollection.interface.parseLog(log))[0];
      
      const tokenId = tokenMintedEvent.args.tokenId;
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: `NFT minted successfully with Token ID: ${tokenId}`,
      }));
      
      // Reset form
      setName('');
      setDescription('');
      setImageFile(null);
      setImagePreview('');
      setAttributes([{ trait_type: '', value: '' }]);
      
      toast({
        title: "Success",
        description: "NFT minted successfully!",
      });
    } catch (error) {
      console.error('Error minting NFT:', error);
      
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
      <h1 className="text-3xl font-bold mb-8">Mint NFT</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Create New NFT</CardTitle>
          <CardDescription>
            Mint a new NFT to the Sample Collection on Sepolia testnet
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleMintNFT} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Awesome NFT"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your NFT..."
                rows={4}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="image">Image</Label>
              <div className="flex items-center gap-4">
                <div className="border border-dashed border-border rounded-lg p-4 w-full">
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <label
                    htmlFor="image"
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    {imagePreview ? (
                      <div className="relative w-full h-48 mb-2">
                        <img
                          src={imagePreview}
                          alt="Image preview"
                          className="w-full h-full object-contain rounded-lg"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-48 bg-muted rounded-lg flex items-center justify-center mb-2">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {imagePreview ? "Change image" : "Upload image"}
                    </span>
                  </label>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Recommended: 1000x1000px, max 5MB, JPG, PNG, or GIF
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Attributes</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addAttribute}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>
              
              {attributes.map((attr, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <Input
                    placeholder="Trait Type (e.g. Color)"
                    value={attr.trait_type}
                    onChange={(e) => handleAttributeChange(index, 'trait_type', e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    placeholder="Value (e.g. Blue)"
                    value={attr.value}
                    onChange={(e) => handleAttributeChange(index, 'value', e.target.value)}
                    className="flex-1"
                  />
                  {attributes.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeAttribute(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            
            <Button
              type="submit"
              className="w-full"
              disabled={!account || isUploading || !isCorrectNetwork || !imageFile}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Mint NFT'
              )}
            </Button>
          </form>
        </CardContent>
        
        <CardFooter className="flex flex-col text-sm text-muted-foreground">
          <p>
            Note: Minting requires a small fee in ETH on Sepolia.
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
