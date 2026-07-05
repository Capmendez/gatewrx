// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract GatewrxToken is ERC20 {
    constructor() ERC20("Gatewrx Token", "GATE") {
        // Mint 1,000,000 tokens to the deployer on deployment
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    /**
     * @dev Mint function that can be called by anyone.
     * WARNING: This is for testing and demo purposes on testnets only.
     */
    function mint(address to, uint256 amount) public {
        _mint(to, amount);
    }
}
