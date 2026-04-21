// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract ABC is ERC1155, Ownable {
    uint256 public nextTokenId;
    string public baseTokenURI;

    constructor(string memory _baseURI) ERC1155(_baseURI) Ownable(msg.sender) {
        baseTokenURI = _baseURI;
    }

    function uri(uint256 tokenId) public view override returns (string memory) {
        return string(abi.encodePacked(baseTokenURI, Strings.toString(tokenId)));
    }

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, nextTokenId, amount, "");
        nextTokenId++;
    }

    function mintBatch(address to, uint256[] memory amounts) public onlyOwner {
        uint256[] memory ids = new uint256[](amounts.length);
        for (uint256 i = 0; i < amounts.length; i++) {
            ids[i] = nextTokenId;
            nextTokenId++;
        }
        _mintBatch(to, ids, amounts, "");
    }

    function setBaseURI(string memory _baseURI) public onlyOwner {
        baseTokenURI = _baseURI;
        _setURI(_baseURI);
    }
}