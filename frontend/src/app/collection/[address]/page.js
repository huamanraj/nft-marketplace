'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { ethers } from 'ethers';
import { useWeb3 } from '@/context/Web3Context';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import TransactionModal from '@/components/ui/transaction-modal';
import { uploadFileToPinata, uploadJSONToPinata } from '@/services/pinata';

export default function CollectionManagePage() {
  const params = useParams();
  const collectionAddress = params.address;
  const { signer, account, isCorrectNetwork } = useWeb3();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [info, setInfo] = useState({ name: '', symbol: '', maxSupply: 0, mintPriceEth: '0', publicMintEnabled: false });

  const [mintTo, setMintTo] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [nftName, setNftName] = useState('');
  const [nftDesc, setNftDesc] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [updating, setUpdating] = useState(false);
  const [newPrice, setNewPrice] = useState('');

  const [txModal, setTxModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    status: '',
    txHash: '',
    errorMessage: '',
  });

  const collectionAbi = useMemo(() => [
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function owner() view returns (address)',
    'function maxSupply() view returns (uint256)',
    'function mintPrice() view returns (uint256)',
    'function publicMintEnabled() view returns (bool)',
    'function setPublicMintEnabled(bool enabled)',
    'function setMintPrice(uint256 newPrice)',
    'function mint(address to, string tokenURI) payable',
  ], []);

  const contract = useMemo(() => {
    if (!signer) return null;
    try {
      return new ethers.Contract(collectionAddress, collectionAbi, signer);
    } catch (e) {
      return null;
    }
  }, [collectionAddress, collectionAbi, signer]);

  useEffect(() => {
    const load = async () => {
      if (!contract) {
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        const [name, symbol, ownerAddr, maxSupply, mintPrice, publicMintEnabled] = await Promise.all([
          contract.name(),
          contract.symbol(),
          contract.owner(),
          contract.maxSupply(),
          contract.mintPrice(),
          contract.publicMintEnabled(),
        ]);
        setInfo({
          name,
          symbol,
          maxSupply: Number(maxSupply),
          mintPriceEth: ethers.formatEther(mintPrice),
          publicMintEnabled,
        });
        setIsOwner(account && ownerAddr && account.toLowerCase() === ownerAddr.toLowerCase());
      } catch (e) {
        console.error('Failed to load collection:', e);
        toast({ title: 'Error', description: 'Failed to load collection', variant: 'destructive' });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [contract, account, toast]);

  const onSelectImage = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleMint = async (e) => {
    e.preventDefault();
    if (!account || !isCorrectNetwork || !contract) {
      toast({ title: 'Error', description: 'Connect wallet on Sepolia', variant: 'destructive' });
      return;
    }
    if (!mintTo || !nftName) {
      toast({ title: 'Error', description: 'Provide recipient and name', variant: 'destructive' });
      return;
    }
    try {
      setIsUploading(true);
      setTxModal({ isOpen: true, title: 'Mint NFT', description: 'Uploading metadata to IPFS...', status: 'pending' });

      let imageUrl = '';
      if (imageFile) {
        const res = await uploadFileToPinata(imageFile);
        if (!res.success) throw new Error('Image upload failed');
        imageUrl = res.ipfsUrl;
      }

      const metadata = {
        name: nftName,
        description: nftDesc,
        image: imageUrl,
      };
      const metaRes = await uploadJSONToPinata(metadata, `${nftName}-metadata`);
      if (!metaRes.success) throw new Error('Metadata upload failed');

      setTxModal((p) => ({ ...p, description: 'Confirm the mint in your wallet' }));
      const tx = await contract.mint(mintTo, metaRes.ipfsUrl, {
        value: ethers.parseEther(info.mintPriceEth || '0'),
      });
      setTxModal((p) => ({ ...p, status: 'confirming', txHash: tx.hash }));
      const rc = await tx.wait();
      if (rc?.status !== 1) throw new Error('Mint failed');
      setTxModal((p) => ({ ...p, status: 'success', description: 'Minted successfully' }));
      setNftName('');
      setNftDesc('');
      setMintTo('');
      setImageFile(null);
      setImagePreview('');
    } catch (err) {
      console.error('Mint error:', err);
      setTxModal((p) => ({ ...p, status: 'error', errorMessage: err.message || 'Mint failed' }));
    } finally {
      setIsUploading(false);
    }
  };

  const togglePublicMint = async () => {
    if (!isOwner || !contract) return;
    try {
      setUpdating(true);
      const tx = await contract.setPublicMintEnabled(!info.publicMintEnabled);
      setTxModal({ isOpen: true, title: 'Update Settings', description: 'Confirm transaction', status: 'pending', txHash: tx.hash });
      const rc = await tx.wait();
      if (rc?.status !== 1) throw new Error('Update failed');
      setInfo((p) => ({ ...p, publicMintEnabled: !p.publicMintEnabled }));
      setTxModal((p) => ({ ...p, status: 'success', description: 'Updated successfully' }));
    } catch (e) {
      setTxModal((p) => ({ ...p, status: 'error', errorMessage: e.message || 'Transaction failed' }));
    } finally {
      setUpdating(false);
    }
  };

  const updateMintPrice = async () => {
    if (!isOwner || !contract) return;
    if (!newPrice || Number(newPrice) < 0) return;
    try {
      setUpdating(true);
      const wei = ethers.parseEther(newPrice);
      const tx = await contract.setMintPrice(wei);
      setTxModal({ isOpen: true, title: 'Update Mint Price', description: 'Confirm transaction', status: 'pending', txHash: tx.hash });
      const rc = await tx.wait();
      if (rc?.status !== 1) throw new Error('Update failed');
      setInfo((p) => ({ ...p, mintPriceEth: newPrice }));
      setNewPrice('');
      setTxModal((p) => ({ ...p, status: 'success', description: 'Mint price updated' }));
    } catch (e) {
      setTxModal((p) => ({ ...p, status: 'error', errorMessage: e.message || 'Transaction failed' }));
    } finally {
      setUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">{info.name} ({info.symbol})</h1>
      <p className="text-muted-foreground mb-6">Contract: {collectionAddress}</p>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mint NFT</CardTitle>
            <CardDescription>Mint price: {info.mintPriceEth} ETH</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleMint} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="mintTo">Recipient Address</Label>
                <Input id="mintTo" value={mintTo} onChange={(e) => setMintTo(e.target.value)} placeholder={account || '0x...'} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nftName">NFT Name</Label>
                <Input id="nftName" value={nftName} onChange={(e) => setNftName(e.target.value)} placeholder="My NFT" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nftDesc">Description</Label>
                <Input id="nftDesc" value={nftDesc} onChange={(e) => setNftDesc(e.target.value)} placeholder="Optional" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="image">Image</Label>
                <input id="image" type="file" accept="image/*" onChange={onSelectImage} />
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded" />
                )}
              </div>
              <Button type="submit" className="w-full" disabled={!account || !isCorrectNetwork || isUploading}>
                {isUploading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Minting...</>) : 'Mint'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Collection Settings</CardTitle>
            <CardDescription>Max supply: {info.maxSupply}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Public Mint</div>
                <div className="text-sm text-muted-foreground">{info.publicMintEnabled ? 'Enabled' : 'Disabled'}</div>
              </div>
              <Button variant="outline" disabled={!isOwner || updating} onClick={togglePublicMint}>
                {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : info.publicMintEnabled ? 'Disable' : 'Enable'}
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Mint Price (ETH)</Label>
              <div className="flex gap-2">
                <Input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder={info.mintPriceEth} />
                <Button disabled={!isOwner || updating || !newPrice} onClick={updateMintPrice}>
                  {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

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


