// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";
import "../collections/NFTCollection.sol";

contract CollectionFactory is Ownable {
    address[] public deployedCollections;
    mapping(address => address[]) public userCollections;
    
    uint256 public deploymentFee = 0.01 ether;
    
    event CollectionDeployed(
        address indexed creator,
        address indexed collection,
        string name,
        string symbol
    );
    
    constructor() Ownable(msg.sender) {}
    
    function createCollection(
        string memory name,
        string memory symbol,
        uint256 maxSupply,
        uint256 mintPrice
    ) external payable returns (address) {
        require(msg.value >= deploymentFee, "Insufficient deployment fee");
        
        NFTCollection newCollection = new NFTCollection(
            name,
            symbol,
            msg.sender,
            maxSupply,
            mintPrice
        );
        
        address collectionAddress = address(newCollection);
        
        deployedCollections.push(collectionAddress);
        userCollections[msg.sender].push(collectionAddress);
        
        emit CollectionDeployed(msg.sender, collectionAddress, name, symbol);
        
        return collectionAddress;
    }
    
    function getUserCollections(address user) external view returns (address[] memory) {
        return userCollections[user];
    }
    
    function getTotalCollections() external view returns (uint256) {
        return deployedCollections.length;
    }
    
    function setDeploymentFee(uint256 newFee) external onlyOwner {
        deploymentFee = newFee;
    }
    
    function withdrawFees() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}
