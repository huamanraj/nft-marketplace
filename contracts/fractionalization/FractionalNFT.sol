// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract FractionalNFT is ERC20, IERC721Receiver, Ownable, ReentrancyGuard {
    IERC721 public nftContract;
    uint256 public tokenId;
    uint256 public totalShares;
    uint256 public reservePrice;
    bool public buyoutEnabled;
    
    mapping(address => uint256) public buyoutOffers;
    uint256 public highestBuyoutOffer;
    address public highestBuyoutBidder;
    
    event SharesPurchased(address indexed buyer, uint256 amount, uint256 price);
    event BuyoutProposed(address indexed bidder, uint256 amount);
    event BuyoutExecuted(address indexed buyer, uint256 amount);
    event NFTRedeemed(address indexed redeemer);
    
    constructor(
        address _nftContract,
        uint256 _tokenId,
        uint256 _totalShares,
        uint256 _reservePrice,
        string memory _name,
        string memory _symbol
    ) ERC20(_name, _symbol) Ownable(msg.sender) {
        nftContract = IERC721(_nftContract);
        tokenId = _tokenId;
        totalShares = _totalShares;
        reservePrice = _reservePrice;
        
        _mint(msg.sender, _totalShares);
    }
    
    function proposeBuyout() external payable nonReentrant {
        require(msg.value >= reservePrice, "Below reserve price");
        require(msg.value > highestBuyoutOffer, "Bid too low");
        
        if (highestBuyoutBidder != address(0)) {
            payable(highestBuyoutBidder).transfer(highestBuyoutOffer);
        }
        
        buyoutOffers[msg.sender] = msg.value;
        highestBuyoutOffer = msg.value;
        highestBuyoutBidder = msg.sender;
        
        emit BuyoutProposed(msg.sender, msg.value);
        
        // If bidder owns majority, execute buyout immediately
        if (balanceOf(msg.sender) > totalShares / 2) {
            _executeBuyout();
        }
    }
    
    function executeBuyout() external nonReentrant {
        require(msg.sender == highestBuyoutBidder, "Not highest bidder");
        require(balanceOf(msg.sender) > totalShares / 2, "Insufficient shares");
        
        _executeBuyout();
    }
    
    function _executeBuyout() internal {
        buyoutEnabled = true;
        
        // Transfer NFT to buyer
        nftContract.safeTransferFrom(address(this), highestBuyoutBidder, tokenId);
        
        emit BuyoutExecuted(highestBuyoutBidder, highestBuyoutOffer);
    }
    
    function claimBuyoutProceeds() external nonReentrant {
        require(buyoutEnabled, "Buyout not executed");
        
        uint256 userShares = balanceOf(msg.sender);
        require(userShares > 0, "No shares to claim");
        
        uint256 proceeds = (highestBuyoutOffer * userShares) / totalShares;
        
        _burn(msg.sender, userShares);
        payable(msg.sender).transfer(proceeds);
    }
    
    function redeemNFT() external {
        require(balanceOf(msg.sender) == totalShares, "Must own all shares");
        require(!buyoutEnabled, "Buyout already executed");
        
        _burn(msg.sender, totalShares);
        nftContract.safeTransferFrom(address(this), msg.sender, tokenId);
        
        emit NFTRedeemed(msg.sender);
    }
    
    function onERC721Received(address, address, uint256, bytes calldata) external pure override returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }
}
