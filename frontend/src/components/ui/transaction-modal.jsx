'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function TransactionModal({
  isOpen,
  onClose,
  title,
  description,
  status,
  txHash,
  errorMessage,
  onRetry,
}) {
  const [showModal, setShowModal] = useState(isOpen);

  useEffect(() => {
    setShowModal(isOpen);
  }, [isOpen]);

  const handleClose = () => {
    setShowModal(false);
    if (onClose) onClose();
  };

  const getStatusContent = () => {
    switch (status) {
      case 'pending':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-center text-muted-foreground">
              Transaction is being processed. Please wait...
            </p>
          </div>
        );
      case 'confirming':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-center text-muted-foreground">
              Waiting for confirmation. This may take a few moments...
            </p>
            {txHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline mt-2 text-sm"
              >
                View on Etherscan
              </a>
            )}
          </div>
        );
      case 'success':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
            <p className="text-center font-medium">Transaction successful!</p>
            {txHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline mt-2 text-sm"
              >
                View on Etherscan
              </a>
            )}
          </div>
        );
      case 'error':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <XCircle className="h-12 w-12 text-destructive mb-4" />
            <p className="text-center font-medium">Transaction failed</p>
            <p className="text-center text-muted-foreground text-sm mt-2">
              {errorMessage || 'Something went wrong with your transaction.'}
            </p>
            {onRetry && (
              <Button onClick={onRetry} className="mt-4">
                Retry
              </Button>
            )}
          </div>
        );
      case 'warning':
        return (
          <div className="flex flex-col items-center justify-center py-8">
            <AlertCircle className="h-12 w-12 text-yellow-500 mb-4" />
            <p className="text-center font-medium">Action Required</p>
            <p className="text-center text-muted-foreground text-sm mt-2">
              {errorMessage || 'Please check your wallet and approve the transaction.'}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <Dialog open={showModal} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title || 'Transaction'}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="py-4">{getStatusContent()}</div>
        {status === 'success' && (
          <div className="flex justify-end">
            <Button onClick={handleClose}>Close</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
