// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract NFTCollection is ERC721, ERC721URIStorage, ERC721Burnable, Ownable, ReentrancyGuard {
    uint256 private _nextTokenId;
    uint256 public maxSupply;
    uint256 public mintPrice;
    bool public publicMintEnabled;
    
    mapping(address => bool) public whitelist;
    mapping(uint256 => bool) public lazyClaimed;
    
    struct LazyMintData {
        address to;
        string tokenURI;
        bytes signature;
    }
    
    event TokenMinted(address indexed to, uint256 indexed tokenId, string tokenURI);
    event LazyMintClaimed(address indexed to, uint256 indexed tokenId);
    
    constructor(
        string memory name,
        string memory symbol,
        address owner,
        uint256 _maxSupply,
        uint256 _mintPrice
    ) ERC721(name, symbol) Ownable(owner) {
        maxSupply = _maxSupply;
        mintPrice = _mintPrice;
        _nextTokenId = 1;
    }

    function mint(address to, string memory tokenURI) external payable nonReentrant {
        require(publicMintEnabled || whitelist[msg.sender], "Minting not allowed");
        require(_nextTokenId <= maxSupply, "Max supply reached");
        require(msg.value >= mintPrice, "Insufficient payment");
        
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);
        
        emit TokenMinted(to, tokenId, tokenURI);
    }

    function ownerMint(address to, string memory tokenURI) external onlyOwner {
        require(_nextTokenId <= maxSupply, "Max supply reached");
        
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);
        
        emit TokenMinted(to, tokenId, tokenURI);
    }

    function batchMint(address[] calldata recipients, string[] calldata tokenURIs) external onlyOwner {
        require(recipients.length == tokenURIs.length, "Arrays length mismatch");
        require(_nextTokenId + recipients.length <= maxSupply, "Exceeds max supply");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            uint256 tokenId = _nextTokenId++;
            _safeMint(recipients[i], tokenId);
            _setTokenURI(tokenId, tokenURIs[i]);
            emit TokenMinted(recipients[i], tokenId, tokenURIs[i]);
        }
    }

    function lazyMint(LazyMintData calldata data) external nonReentrant {
        require(msg.sender == data.to, "Invalid claimer");
        require(!lazyClaimed[_nextTokenId], "Already claimed");
        require(_nextTokenId <= maxSupply, "Max supply reached");
        
        // Verify signature (simplified - implement proper signature verification)
        require(_verifySignature(data), "Invalid signature");
        
        uint256 tokenId = _nextTokenId++;
        lazyClaimed[tokenId] = true;
        
        _safeMint(data.to, tokenId);
        _setTokenURI(tokenId, data.tokenURI);
        
        emit LazyMintClaimed(data.to, tokenId);
    }

    function _verifySignature(LazyMintData calldata data) internal view returns (bool) {
        // Implement proper signature verification logic
        return true; // Placeholder
    }

    function setPublicMintEnabled(bool enabled) external onlyOwner {
        publicMintEnabled = enabled;
    }

    function setMintPrice(uint256 newPrice) external onlyOwner {
        mintPrice = newPrice;
    }

    function addToWhitelist(address[] calldata addresses) external onlyOwner {
        for (uint256 i = 0; i < addresses.length; i++) {
            whitelist[addresses[i]] = true;
        }
    }

    function removeFromWhitelist(address[] calldata addresses) external onlyOwner {
        for (uint256 i = 0; i < addresses.length; i++) {
            whitelist[addresses[i]] = false;
        }
    }

    function withdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    // Override required functions
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
