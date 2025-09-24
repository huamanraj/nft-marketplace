import axios from 'axios';

// Pinata API endpoints
const PINATA_API_URL = 'https://api.pinata.cloud/pinning';

// Helper function to convert file to base64
const toBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = error => reject(error);
});

// Upload file to Pinata
export async function uploadFileToPinata(file) {
  try {
   

    // Get API keys from environment variables
    const API_KEY = "8d57c4da1e016d2491e9";
    const SECRET_KEY ="7a0555c95d0c082d00c680422c76b98079e0cce2cc8df920a4a3b399eaf5ae8c";
    
    if (!API_KEY || !SECRET_KEY) {
      throw new Error('Pinata API keys not found');
    }

    // Create form data
    const formData = new FormData();
    formData.append('file', file);

    // Upload to Pinata
    const response = await axios.post(
      `${PINATA_API_URL}/pinFileToIPFS`,
      formData,
      {
        headers: {
          'pinata_api_key': API_KEY,
          'pinata_secret_api_key': SECRET_KEY,
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return {
      success: true,
      ipfsHash: response.data.IpfsHash,
      pinataUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
      ipfsUrl: `ipfs://${response.data.IpfsHash}`
    };
  } catch (error) {
    console.error('Error uploading file to Pinata:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload file to IPFS'
    };
  }
}

// Upload JSON metadata to Pinata
export async function uploadJSONToPinata(metadata, name) {
  try {
    // Get API keys - using the same keys as uploadFileToPinata for consistency
    const API_KEY = "8d57c4da1e016d2491e9";
    const SECRET_KEY = "7a0555c95d0c082d00c680422c76b98079e0cce2cc8df920a4a3b399eaf5ae8c";
    
    if (!API_KEY || !SECRET_KEY) {
      throw new Error('Pinata API keys not found');
    }

    // Upload to Pinata
    const response = await axios.post(
      `${PINATA_API_URL}/pinJSONToIPFS`,
      {
        pinataContent: metadata,
        pinataMetadata: {
          name: name || 'NFT Metadata'
        }
      },
      {
        headers: {
          'pinata_api_key': API_KEY,
          'pinata_secret_api_key': SECRET_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    return {
      success: true,
      ipfsHash: response.data.IpfsHash,
      pinataUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
      ipfsUrl: `ipfs://${response.data.IpfsHash}`
    };
  } catch (error) {
    console.error('Error uploading JSON to Pinata:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload metadata to IPFS'
    };
  }
}

// Generate NFT metadata
export function generateNFTMetadata(name, description, imageIpfsUrl, attributes = []) {
  return {
    name,
    description,
    image: imageIpfsUrl,
    attributes
  };
}

// Fetch metadata from IPFS
export async function fetchMetadataFromIPFS(uri) {
  try {
    // Handle ipfs:// protocol
    let url = uri;
    if (uri.startsWith('ipfs://')) {
      url = `https://gateway.pinata.cloud/ipfs/${uri.replace('ipfs://', '')}`;
    }

    const response = await axios.get(url);
    return {
      success: true,
      metadata: response.data
    };
  } catch (error) {
    console.error('Error fetching metadata from IPFS:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch metadata from IPFS'
    };
  }
}

// Get IPFS gateway URL
export function getIPFSGatewayURL(ipfsUri) {
  if (!ipfsUri) return '';
  if (ipfsUri.startsWith('ipfs://')) {
    const customGateway = process.env.NEXT_PUBLIC_IPFS_GATEWAY;
    if (customGateway) {
      return `${customGateway}${ipfsUri.replace('ipfs://', '')}`;
    }
    return `https://gateway.pinata.cloud/ipfs/${ipfsUri.replace('ipfs://', '')}`;
  }
  return ipfsUri;
}
