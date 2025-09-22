// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract AirdropContract is Ownable, ReentrancyGuard {
    event ERC721Airdrop(address indexed nftContract, address indexed from, address[] recipients, uint256[] tokenIds);
    event ERC1155Airdrop(address indexed nftContract, address indexed from, address[] recipients, uint256[] tokenIds, uint256[] amounts);
    
    constructor() Ownable(msg.sender) {}
    
    function airdropERC721(
        address nftContract,
        address[] calldata recipients,
        uint256[] calldata tokenIds
    ) external nonReentrant {
        require(recipients.length == tokenIds.length, "Arrays length mismatch");
        
        IERC721 nft = IERC721(nftContract);
        
        for (uint256 i = 0; i < recipients.length; i++) {
            require(nft.ownerOf(tokenIds[i]) == msg.sender, "Not token owner");
            require(nft.isApprovedForAll(msg.sender, address(this)) || 
                   nft.getApproved(tokenIds[i]) == address(this), "Not approved");
            
            nft.safeTransferFrom(msg.sender, recipients[i], tokenIds[i]);
        }
        
        emit ERC721Airdrop(nftContract, msg.sender, recipients, tokenIds);
    }
    
    function airdropERC1155(
        address nftContract,
        address[] calldata recipients,
        uint256[] calldata tokenIds,
        uint256[] calldata amounts
    ) external nonReentrant {
        require(recipients.length == tokenIds.length, "Arrays length mismatch");
        require(tokenIds.length == amounts.length, "Arrays length mismatch");
        
        IERC1155 nft = IERC1155(nftContract);
        require(nft.isApprovedForAll(msg.sender, address(this)), "Not approved");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            require(nft.balanceOf(msg.sender, tokenIds[i]) >= amounts[i], "Insufficient balance");
            nft.safeTransferFrom(msg.sender, recipients[i], tokenIds[i], amounts[i], "");
        }
        
        emit ERC1155Airdrop(nftContract, msg.sender, recipients, tokenIds, amounts);
    }
    
    function batchTransferERC721(
        address nftContract,
        address to,
        uint256[] calldata tokenIds
    ) external nonReentrant {
        IERC721 nft = IERC721(nftContract);
        
        for (uint256 i = 0; i < tokenIds.length; i++) {
            require(nft.ownerOf(tokenIds[i]) == msg.sender, "Not token owner");
            nft.safeTransferFrom(msg.sender, to, tokenIds[i]);
        }
    }
}
