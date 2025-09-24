"use client";
import { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';

// Contract ABIs
import NFTMarketplaceABI from '../abi/NFTMarketplace.json';
import CollectionFactoryABI from '../abi/CollectionFactory.json';
import AirdropContractABI from '../abi/AirdropContract.json';
import NFTCollectionABI from '../abi/NFTCollection.json';
import FractionalNFTABI from '../abi/FractionalNFT.json';

// Contract addresses from Sepolia deployment
const CONTRACT_ADDRESSES = {
  marketplace: "0x1ce9370f9fF9d66577508578Ef6DcAA07aE1beC8",
  collectionFactory: "0xa03Ae601a5e5b5cFC60228A18ae385453cC044B5",
  airdropContract: "0x46B8833CCe31ef4B38A2610F60ED0fE3C4644288",
  sampleCollection: "0x1C4d88F8290a8c52c880f3f0664466b43BC88061",
  fractionalNFT: "0xA5Fe89e65356Ea2cb53A3527e248E150B4F2741f"
};

// Sepolia chain ID
const SEPOLIA_CHAIN_ID = 11155111;

const Web3Context = createContext();

export function Web3Provider({ children }) {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [contracts, setContracts] = useState({});
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize provider from window.ethereum
  useEffect(() => {
    const initProvider = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.BrowserProvider(window.ethereum);
          setProvider(provider);
          
          const network = await provider.getNetwork();
          setChainId(Number(network.chainId));
          setIsCorrectNetwork(Number(network.chainId) === SEPOLIA_CHAIN_ID);

          // Listen for account changes
          window.ethereum.on('accountsChanged', handleAccountsChanged);
          
          // Listen for chain changes
          window.ethereum.on('chainChanged', (chainId) => {
            window.location.reload();
          });

          // Check if wallet was previously connected and auto-reconnect
          const wasConnected = localStorage.getItem('walletConnected');
          if (wasConnected === 'true') {
            await autoReconnect(provider);
          }

          setIsInitialized(true);
          return provider;
        } catch (error) {
          console.error("Error initializing provider:", error);
          setError("Failed to connect to Ethereum provider");
          setIsInitialized(true);
        }
      } else {
        setError("Please install MetaMask to use this dApp");
        setIsInitialized(true);
      }
    };

    initProvider();

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  // Get the currently active account from MetaMask
  const getActiveAccount = async () => {
    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        // The first account is the currently selected/active account in MetaMask
        return accounts[0];
      }
      return null;
    } catch (error) {
      console.error("Error getting active account:", error);
      return null;
    }
  };

  // Auto-reconnect function
  const autoReconnect = async (provider) => {
    try {
      // Get the currently active account
      const activeAccount = await getActiveAccount();
      
      if (activeAccount) {
        console.log('Auto-reconnecting to active account:', activeAccount);
        setAccount(activeAccount);
        
        // Get signer for the active account
        const signer = await provider.getSigner();
        setSigner(signer);
        
        // Get balance
        const balance = await provider.getBalance(activeAccount);
        setBalance(ethers.formatEther(balance));
        
        // Initialize contracts
        initializeContracts(provider, signer);
        
        // Update network status
        const network = await provider.getNetwork();
        setChainId(Number(network.chainId));
        setIsCorrectNetwork(Number(network.chainId) === SEPOLIA_CHAIN_ID);
        
        console.log('Auto-reconnected to active account:', activeAccount);
      } else {
        // No accounts available, clear connection state
        localStorage.removeItem('walletConnected');
      }
    } catch (error) {
      console.error("Error during auto-reconnect:", error);
      localStorage.removeItem('walletConnected');
    }
  };

  // Handle account changes
  const handleAccountsChanged = async (accounts) => {
    if (accounts.length === 0) {
      // User disconnected their wallet
      setAccount(null);
      setSigner(null);
      setBalance(null);
      setContracts({});
      localStorage.removeItem('walletConnected');
      console.log('Wallet disconnected');
    } else {
      // Account changed - get the currently active account
      const activeAccount = await getActiveAccount();
      
      if (activeAccount && activeAccount !== account) {
        console.log('Account changed to active account:', activeAccount);
        setAccount(activeAccount);
        
        if (provider) {
          try {
            const signer = await provider.getSigner();
            setSigner(signer);
            
            const balance = await provider.getBalance(activeAccount);
            setBalance(ethers.formatEther(balance));
            
            initializeContracts(provider, signer);
            
            // Update network status
            const network = await provider.getNetwork();
            setChainId(Number(network.chainId));
            setIsCorrectNetwork(Number(network.chainId) === SEPOLIA_CHAIN_ID);
            
            console.log('Successfully switched to active account:', activeAccount);
          } catch (error) {
            console.error("Error handling account change:", error);
          }
        }
      }
    }
  };

  // Connect wallet function
  const connectWallet = async () => {
    if (!provider) return;
    
    setIsConnecting(true);
    setError(null);
    
    try {
      // First, request account access to ensure we have permission
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      // Get the currently active account from MetaMask
      const activeAccount = await getActiveAccount();
      
      if (!activeAccount) {
        throw new Error("No active account found. Please unlock your wallet and select an account.");
      }
      
      // Verify this is the account we want to connect to
      console.log('Connecting to active account:', activeAccount);
      
      setAccount(activeAccount);
      
      // Get signer for the specific account
      const signer = await provider.getSigner();
      setSigner(signer);
      
      // Get balance for the active account
      const balance = await provider.getBalance(activeAccount);
      setBalance(ethers.formatEther(balance));
      
      // Initialize contracts
      initializeContracts(provider, signer);
      
      // Check if on Sepolia network
      const network = await provider.getNetwork();
      setChainId(Number(network.chainId));
      setIsCorrectNetwork(Number(network.chainId) === SEPOLIA_CHAIN_ID);
      
      // Save connection state to localStorage
      localStorage.setItem('walletConnected', 'true');
      
      if (Number(network.chainId) !== SEPOLIA_CHAIN_ID) {
        setError("Please switch to Sepolia network");
      }
      
      console.log('Wallet connected successfully to active account:', activeAccount);
    } catch (error) {
      console.error("Error connecting wallet:", error);
      setError(error.message || "Failed to connect wallet");
      // Clear connection state on error
      localStorage.removeItem('walletConnected');
    } finally {
      setIsConnecting(false);
    }
  };

  // Initialize contract instances
  const initializeContracts = (provider, signer) => {
    try {
      const marketplaceContract = new ethers.Contract(
        CONTRACT_ADDRESSES.marketplace,
        NFTMarketplaceABI,
        signer || provider
      );
      
      const collectionFactoryContract = new ethers.Contract(
        CONTRACT_ADDRESSES.collectionFactory,
        CollectionFactoryABI,
        signer || provider
      );
      
      const airdropContract = new ethers.Contract(
        CONTRACT_ADDRESSES.airdropContract,
        AirdropContractABI,
        signer || provider
      );
      
      const sampleCollectionContract = new ethers.Contract(
        CONTRACT_ADDRESSES.sampleCollection,
        NFTCollectionABI,
        signer || provider
      );
      
      const fractionalNFTContract = new ethers.Contract(
        CONTRACT_ADDRESSES.fractionalNFT,
        FractionalNFTABI,
        signer || provider
      );
      
      setContracts({
        marketplace: marketplaceContract,
        collectionFactory: collectionFactoryContract,
        airdropContract: airdropContract,
        sampleCollection: sampleCollectionContract,
        fractionalNFT: fractionalNFTContract
      });
    } catch (error) {
      console.error("Error initializing contracts:", error);
      setError("Failed to initialize contracts");
    }
  };

  // Switch to Sepolia network
  const switchToSepolia = async () => {
    if (!window.ethereum) return;
    
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${SEPOLIA_CHAIN_ID.toString(16)}` }],
      });
    } catch (switchError) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${SEPOLIA_CHAIN_ID.toString(16)}`,
                chainName: 'Sepolia Test Network',
                nativeCurrency: {
                  name: 'Sepolia ETH',
                  symbol: 'ETH',
                  decimals: 18,
                },
                rpcUrls: ['https://sepolia.infura.io/v3/'],
                blockExplorerUrls: ['https://sepolia.etherscan.io'],
              },
            ],
          });
        } catch (addError) {
          console.error("Error adding Sepolia network:", addError);
          setError("Failed to add Sepolia network");
        }
      } else {
        console.error("Error switching to Sepolia:", switchError);
        setError("Failed to switch to Sepolia network");
      }
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null);
    setSigner(null);
    setBalance(null);
    setContracts({});
    localStorage.removeItem('walletConnected');
    console.log('Wallet disconnected');
  };

  const value = {
    provider,
    signer,
    account,
    chainId,
    balance,
    isConnecting,
    error,
    contracts,
    isCorrectNetwork,
    isInitialized,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
    CONTRACT_ADDRESSES,
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
}

export const useWeb3 = () => useContext(Web3Context);
