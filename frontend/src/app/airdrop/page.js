'use client';

import { useState } from 'react';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Plus, Trash } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import { ethers } from 'ethers';

export default function AirdropPage() {
  const { contracts, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();
  
  // Form state
  const [nftContract, setNftContract] = useState('');
  const [recipients, setRecipients] = useState(['']);
  const [tokenIds, setTokenIds] = useState(['']);
  const [bulkInput, setBulkInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Transaction modal state
  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });
  
  // Add recipient field
  const addRecipient = () => {
    setRecipients([...recipients, '']);
    setTokenIds([...tokenIds, '']);
  };
  
  // Remove recipient field
  const removeRecipient = (index) => {
    const newRecipients = [...recipients];
    const newTokenIds = [...tokenIds];
    
    newRecipients.splice(index, 1);
    newTokenIds.splice(index, 1);
    
    setRecipients(newRecipients);
    setTokenIds(newTokenIds);
  };
  
  // Handle recipient change
  const handleRecipientChange = (index, value) => {
    const newRecipients = [...recipients];
    newRecipients[index] = value;
    setRecipients(newRecipients);
  };
  
  // Handle token ID change
  const handleTokenIdChange = (index, value) => {
    const newTokenIds = [...tokenIds];
    newTokenIds[index] = value;
    setTokenIds(newTokenIds);
  };
  
  // Parse bulk input
  const parseBulkInput = () => {
    try {
      // Expected format: address,tokenId (one per line)
      const lines = bulkInput.trim().split('\n');
      const newRecipients = [];
      const newTokenIds = [];
      
      lines.forEach(line => {
        const [address, tokenId] = line.trim().split(',');
        if (address && tokenId) {
          newRecipients.push(address.trim());
          newTokenIds.push(tokenId.trim());
        }
      });
      
      if (newRecipients.length > 0) {
        setRecipients(newRecipients);
        setTokenIds(newTokenIds);
        
        toast({
          title: "Success",
          description: `Parsed ${newRecipients.length} recipients`,
        });
      } else {
        toast({
          title: "Error",
          description: "No valid entries found. Please use format: address,tokenId (one per line)",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error parsing bulk input:', error);
      toast({
        title: "Error",
        description: "Failed to parse bulk input. Please use format: address,tokenId (one per line)",
        variant: "destructive",
      });
    }
  };
  
  // Execute airdrop
  const handleAirdrop = async (e) => {
    e.preventDefault();
    
    if (!account || !isCorrectNetwork) {
      toast({
        title: "Error",
        description: "Please connect your wallet to Sepolia network",
        variant: "destructive",
      });
      return;
    }
    
    if (!nftContract || recipients.some(r => !r) || tokenIds.some(t => !t)) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Validate contract address
      if (!ethers.isAddress(nftContract)) {
        throw new Error("Invalid NFT contract address");
      }
      
      // Validate recipient addresses
      for (const recipient of recipients) {
        if (!ethers.isAddress(recipient)) {
          throw new Error(`Invalid recipient address: ${recipient}`);
        }
      }
      
      // Convert token IDs to numbers
      const tokenIdsNumbers = tokenIds.map(id => {
        const num = parseInt(id);
        if (isNaN(num) || num <= 0) {
          throw new Error(`Invalid token ID: ${id}`);
        }
        return num;
      });
      
      setTxModal({
        isOpen: true,
        title: "Airdrop NFTs",
        description: "Approving NFTs for airdrop contract...",
        status: "pending",
      });
      
      // Create NFT contract instance
      const nftContractInstance = new ethers.Contract(
        nftContract,
        [
          'function setApprovalForAll(address operator, bool approved) public',
          'function isApprovedForAll(address owner, address operator) view returns (bool)'
        ],
        contracts.airdropContract.runner.provider.getSigner()
      );
      
      // Check if already approved
      const isApproved = await nftContractInstance.isApprovedForAll(
        account,
        contracts.airdropContract.target
      );
      
      // Approve airdrop contract if needed
      if (!isApproved) {
        const approveTx = await nftContractInstance.setApprovalForAll(
          contracts.airdropContract.target,
          true
        );
        
        setTxModal(prev => ({
          ...prev,
          status: "confirming",
          txHash: approveTx.hash,
        }));
        
        // Wait for approval confirmation
        await approveTx.wait();
      }
      
      setTxModal(prev => ({
        ...prev,
        description: "Executing airdrop...",
        status: "pending",
      }));
      
      // Execute airdrop
      const airdropTx = await contracts.airdropContract.airdropERC721(
        nftContract,
        recipients,
        tokenIdsNumbers
      );
      
      setTxModal(prev => ({
        ...prev,
        status: "confirming",
        txHash: airdropTx.hash,
      }));
      
      // Wait for airdrop confirmation
      const receipt = await airdropTx.wait();
      
      setTxModal(prev => ({
        ...prev,
        status: "success",
        description: `Successfully airdropped ${recipients.length} NFTs!`,
      }));
      
      // Reset form
      setNftContract('');
      setRecipients(['']);
      setTokenIds(['']);
      setBulkInput('');
      
      toast({
        title: "Success",
        description: `Successfully airdropped ${recipients.length} NFTs!`,
      });
    } catch (error) {
      console.error('Error executing airdrop:', error);
      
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
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">NFT Airdrop</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Airdrop ERC721 NFTs</CardTitle>
          <CardDescription>
            Send NFTs to multiple recipients in a single transaction
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleAirdrop} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="nftContract">NFT Contract Address</Label>
              <Input
                id="nftContract"
                value={nftContract}
                onChange={(e) => setNftContract(e.target.value)}
                placeholder="0x..."
                required
              />
              <p className="text-sm text-muted-foreground">
                The contract address of the NFT collection you want to airdrop
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Recipients & Token IDs</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addRecipient}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Recipient
                </Button>
              </div>
              
              {recipients.map((recipient, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="Recipient Address (0x...)"
                      value={recipient}
                      onChange={(e) => handleRecipientChange(index, e.target.value)}
                      required
                    />
                  </div>
                  <div className="w-24">
                    <Input
                      placeholder="Token ID"
                      value={tokenIds[index]}
                      onChange={(e) => handleTokenIdChange(index, e.target.value)}
                      required
                    />
                  </div>
                  {recipients.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeRecipient(index)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            
            <div className="space-y-2 border-t border-border pt-4">
              <Label htmlFor="bulkInput">Bulk Input</Label>
              <Textarea
                id="bulkInput"
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder="0x1234...5678,1&#10;0x8765...4321,2&#10;..."
                rows={5}
              />
              <p className="text-sm text-muted-foreground">
                Format: address,tokenId (one per line)
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={parseBulkInput}
              >
                Parse Bulk Input
              </Button>
            </div>
            
            <Button
              type="submit"
              className="w-full"
              disabled={!account || isLoading || !isCorrectNetwork}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Execute Airdrop'
              )}
            </Button>
          </form>
        </CardContent>
        
        <CardFooter className="flex flex-col text-sm text-muted-foreground">
          <p>
            Note: You must own the NFTs you want to airdrop and approve the airdrop contract to transfer them.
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
