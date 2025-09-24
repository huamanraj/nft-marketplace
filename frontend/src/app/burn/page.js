'use client';

import { useState } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';

export default function BurnPage() {
  const { signer, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();

  const [contractAddress, setContractAddress] = useState('');
  const [tokenId, setTokenId] = useState('');
  const [isBurning, setIsBurning] = useState(false);

  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });

  const handleBurn = async (e) => {
    e.preventDefault();
    if (!account || !isCorrectNetwork || !signer) {
      toast({ title: 'Error', description: 'Connect wallet on Sepolia', variant: 'destructive' });
      return;
    }
    if (!contractAddress || !tokenId) {
      toast({ title: 'Error', description: 'Enter contract and tokenId', variant: 'destructive' });
      return;
    }
    try {
      setIsBurning(true);
      const abi = ['function ownerOf(uint256) view returns (address)', 'function burn(uint256)'];
      const contract = new ethers.Contract(contractAddress, abi, signer);

      const owner = await contract.ownerOf(tokenId);
      if (owner.toLowerCase() !== account.toLowerCase()) {
        throw new Error('You are not the owner of this token');
      }

      setTxModal({ isOpen: true, title: 'Burn NFT', description: 'Confirm the burn in your wallet', status: 'pending' });
      const tx = await contract.burn(tokenId);
      setTxModal((p) => ({ ...p, status: 'confirming', txHash: tx.hash }));
      const rc = await tx.wait();
      if (rc?.status !== 1) throw new Error('Burn failed');
      setTxModal((p) => ({ ...p, status: 'success', description: 'NFT burned successfully' }));
      setContractAddress('');
      setTokenId('');
    } catch (err) {
      setTxModal((p) => ({ ...p, status: 'error', errorMessage: err.message || 'Burn failed' }));
    } finally {
      setIsBurning(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Burn NFT</h1>
      <Card>
        <CardHeader>
          <CardTitle>Burn your NFT</CardTitle>
          <CardDescription>Only token owner can burn</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleBurn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contract">Contract Address</Label>
              <Input id="contract" value={contractAddress} onChange={(e) => setContractAddress(e.target.value)} placeholder="0x..." required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tokenId">Token ID</Label>
              <Input id="tokenId" type="number" value={tokenId} onChange={(e) => setTokenId(e.target.value)} placeholder="1" required />
            </div>
            <Button type="submit" className="w-full" disabled={!account || !isCorrectNetwork || isBurning}>
              {isBurning ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Burning...</>) : 'Burn'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <TransactionModal
        isOpen={txModal.isOpen}
        onClose={() => setTxModal((p) => ({ ...p, isOpen: false }))}
        title={txModal.title}
        description={txModal.description}
        status={txModal.status}
        txHash={txModal.txHash}
        errorMessage={txModal.errorMessage}
      />
    </div>
  );
}


