import Navbar from './Navbar';
import { Toaster } from '@/components/ui/toaster';

export default function MainLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-border py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>NFT Marketplace on Sepolia Testnet</p>
        </div>
      </footer>
      <Toaster />
    </div>
  );
}
