// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/utils/introspection/ERC165Checker.sol";
import "../interfaces/IMarketplace.sol";

contract NFTMarketplace is IMarketplace, ReentrancyGuard, Ownable {
    using ERC165Checker for address;

    uint256 public platformFee = 250; // 2.5%
    uint256 public constant MAX_FEE = 1000; // 10%
    
    mapping(address => mapping(uint256 => Listing)) public listings;
    mapping(address => mapping(uint256 => Auction)) public auctions;
    mapping(address => mapping(uint256 => Offer[])) public offers;
    mapping(address => uint256) public royalties; // Collection -> royalty percentage
    
    constructor() Ownable(msg.sender) {}

    function listItem(address nftContract, uint256 tokenId, uint256 price) external {
        require(price > 0, "Price must be greater than zero");
        require(_isApprovedOrOwner(nftContract, tokenId, msg.sender), "Not approved or owner");
        
        listings[nftContract][tokenId] = Listing({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            price: price,
            active: true
        });
        
        emit ItemListed(msg.sender, nftContract, tokenId, price);
    }

    function buyItem(address nftContract, uint256 tokenId) external payable nonReentrant {
        Listing memory listing = listings[nftContract][tokenId];
        require(listing.active, "Item not listed");
        require(msg.value >= listing.price, "Insufficient payment");
        
        listings[nftContract][tokenId].active = false;
        
        uint256 totalFees = _calculateFees(nftContract, listing.price);
        uint256 sellerProceeds = listing.price - totalFees;
        
        _transferNFT(nftContract, listing.seller, msg.sender, tokenId);
        
        payable(listing.seller).transfer(sellerProceeds);
        
        if (msg.value > listing.price) {
            payable(msg.sender).transfer(msg.value - listing.price);
        }
        
        emit ItemSold(msg.sender, listing.seller, nftContract, tokenId, listing.price);
    }

    function createAuction(address nftContract, uint256 tokenId, uint256 startingPrice, uint256 duration) external {
        require(startingPrice > 0, "Starting price must be greater than zero");
        require(_isApprovedOrOwner(nftContract, tokenId, msg.sender), "Not approved or owner");
        
        uint256 endTime = block.timestamp + duration;
        
        auctions[nftContract][tokenId] = Auction({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            startingPrice: startingPrice,
            highestBid: 0,
            highestBidder: address(0),
            endTime: endTime,
            active: true
        });
        
        emit AuctionCreated(msg.sender, nftContract, tokenId, startingPrice, endTime);
    }

    function placeBid(address nftContract, uint256 tokenId) external payable nonReentrant {
        Auction storage auction = auctions[nftContract][tokenId];
        require(auction.active, "Auction not active");
        require(block.timestamp < auction.endTime, "Auction ended");
        require(msg.value > auction.highestBid, "Bid too low");
        require(msg.value >= auction.startingPrice, "Below starting price");
        
        if (auction.highestBidder != address(0)) {
            payable(auction.highestBidder).transfer(auction.highestBid);
        }
        
        auction.highestBid = msg.value;
        auction.highestBidder = msg.sender;
        
        emit BidPlaced(msg.sender, nftContract, tokenId, msg.value);
    }

    function finalizeAuction(address nftContract, uint256 tokenId) external nonReentrant {
        Auction storage auction = auctions[nftContract][tokenId];
        require(auction.active, "Auction not active");
        require(block.timestamp >= auction.endTime, "Auction not ended");
        
        auction.active = false;
        
        if (auction.highestBidder != address(0)) {
            uint256 totalFees = _calculateFees(nftContract, auction.highestBid);
            uint256 sellerProceeds = auction.highestBid - totalFees;
            
            _transferNFT(nftContract, auction.seller, auction.highestBidder, tokenId);
            payable(auction.seller).transfer(sellerProceeds);
        }
    }

    function makeOffer(address nftContract, uint256 tokenId, uint256 expiration) external payable {
        require(msg.value > 0, "Offer must be greater than zero");
        require(expiration > block.timestamp, "Invalid expiration");
        
        offers[nftContract][tokenId].push(Offer({
            buyer: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            amount: msg.value,
            expiration: expiration,
            active: true
        }));
        
        emit OfferMade(msg.sender, nftContract, tokenId, msg.value);
    }

    function acceptOffer(address nftContract, uint256 tokenId, uint256 offerIndex) external nonReentrant {
        require(_isApprovedOrOwner(nftContract, tokenId, msg.sender), "Not approved or owner");
        
        Offer storage offer = offers[nftContract][tokenId][offerIndex];
        require(offer.active, "Offer not active");
        require(block.timestamp < offer.expiration, "Offer expired");
        
        offer.active = false;
        
        uint256 totalFees = _calculateFees(nftContract, offer.amount);
        uint256 sellerProceeds = offer.amount - totalFees;
        
        _transferNFT(nftContract, msg.sender, offer.buyer, tokenId);
        payable(msg.sender).transfer(sellerProceeds);
        
        emit OfferAccepted(msg.sender, offer.buyer, nftContract, tokenId, offer.amount);
    }

    function _calculateFees(address nftContract, uint256 price) internal view returns (uint256) {
        uint256 platformFeeAmount = (price * platformFee) / 10000;
        uint256 royaltyAmount = (price * royalties[nftContract]) / 10000;
        return platformFeeAmount + royaltyAmount;
    }

    function _transferNFT(address nftContract, address from, address to, uint256 tokenId) internal {
        if (nftContract.supportsInterface(type(IERC721).interfaceId)) {
            IERC721(nftContract).safeTransferFrom(from, to, tokenId);
        } else if (nftContract.supportsInterface(type(IERC1155).interfaceId)) {
            IERC1155(nftContract).safeTransferFrom(from, to, tokenId, 1, "");
        } else {
            revert("Unsupported NFT contract");
        }
    }

    function _isApprovedOrOwner(address nftContract, uint256 tokenId, address account) internal view returns (bool) {
        if (nftContract.supportsInterface(type(IERC721).interfaceId)) {
            IERC721 nft = IERC721(nftContract);
            return nft.ownerOf(tokenId) == account && 
                   (nft.getApproved(tokenId) == address(this) || nft.isApprovedForAll(account, address(this)));
        }
        return false;
    }

    function setRoyalty(address nftContract, uint256 percentage) external onlyOwner {
        require(percentage <= 1000, "Royalty too high"); // Max 10%
        royalties[nftContract] = percentage;
    }

    function setPlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= MAX_FEE, "Fee too high");
        platformFee = newFee;
    }

    function withdrawFees() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}
