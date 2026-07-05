// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

contract GatewrxNFT is ERC721 {
    uint256 private _nextTokenId;

    constructor() ERC721("Gatewrx NFT", "GWXNFT") {}

    /**
     * @dev Mint function that can be called by anyone.
     * Mints a new token and increments the ID counter.
     */
    function mint(address to) public returns (uint256) {
        uint256 tokenId = _nextTokenId;
        _safeMint(to, tokenId);
        _nextTokenId++;
        return tokenId;
    }

    /**
     * @dev Helper to get the total number of minted tokens (or the next token ID).
     */
    function getNextTokenId() public view returns (uint256) {
        return _nextTokenId;
    }
}
