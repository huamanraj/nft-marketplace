// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IMarketplace {
    struct Listing {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 price;
        bool active;
    }

    struct Auction {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 startingPrice;
        uint256 highestBid;
        address highestBidder;
        uint256 endTime;
        bool active;
    }

    struct Offer {
        address buyer;
        address nftContract;
        uint256 tokenId;
        uint256 amount;
        uint256 expiration;
        bool active;
    }

    event ItemListed(address indexed seller, address indexed nftContract, uint256 indexed tokenId, uint256 price);
    event ItemSold(address indexed buyer, address indexed seller, address indexed nftContract, uint256 tokenId, uint256 price);
    event AuctionCreated(address indexed seller, address indexed nftContract, uint256 indexed tokenId, uint256 startingPrice, uint256 endTime);
    event BidPlaced(address indexed bidder, address indexed nftContract, uint256 indexed tokenId, uint256 amount);
    event OfferMade(address indexed buyer, address indexed nftContract, uint256 indexed tokenId, uint256 amount);
    event OfferAccepted(address indexed seller, address indexed buyer, address indexed nftContract, uint256 tokenId, uint256 amount);
}
