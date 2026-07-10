// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/**
 * @title GatewrxGate
 * @dev On-chain gating contract for Gatewrx protocol.
 * Grants access to holders of a minimum ERC-20 token balance OR any ERC-721 NFT from a specified collection.
 * Access thresholds are configurable by the contract owner.
 */
contract GatewrxGate is Ownable {
    IERC20 public gateToken;
    IERC721 public gateNFT;
    uint256 public minTokenBalance;
    bool public useNFTGating; // true = NFT gating, false = ERC-20 balance gating

    // Events
    event AccessThresholdUpdated(uint256 newMinBalance);
    event GatingModeUpdated(bool useNFT);
    event GatedActionExecuted(address indexed user);

    // Errors
    error ZeroAddress();
    error AccessDenied();

    /**
     * @dev Sets up the gate with token contract addresses and initial minimum balance.
     * @param _gateToken Address of the ERC-20 gate token (GatewrxToken)
     * @param _gateNFT Address of the ERC-721 gate NFT (GatewrxNFT)
     * @param _minTokenBalance Minimum token balance required for ERC-20 gating
     * @param _useNFTGating True to use NFT gating, false to use ERC-20 balance gating
     */
    constructor(
        address _gateToken,
        address _gateNFT,
        uint256 _minTokenBalance,
        bool _useNFTGating
    ) Ownable(msg.sender) {
        if (_gateToken == address(0)) revert ZeroAddress();
        if (_gateNFT == address(0)) revert ZeroAddress();
        gateToken = IERC20(_gateToken);
        gateNFT = IERC721(_gateNFT);
        minTokenBalance = _minTokenBalance;
        useNFTGating = _useNFTGating;
    }

    /**
     * @dev Returns true if the user has access based on current gating mode.
     * Reusable by both the modifier and the frontend via eth_call.
     */
    function hasAccess(address user) public view returns (bool) {
        if (useNFTGating) {
            return gateNFT.balanceOf(user) > 0;
        } else {
            return gateToken.balanceOf(user) >= minTokenBalance;
        }
    }

    /**
     * @dev Modifier that restricts function access to token/NFT holders.
     */
    modifier onlyTokenHolder() {
        if (!hasAccess(msg.sender)) revert AccessDenied();
        _;
    }

    /**
     * @dev Example of a gated action — replace with real protected logic.
     * Emits GatedActionExecuted on success.
     */
    function executeGatedAction() external onlyTokenHolder {
        emit GatedActionExecuted(msg.sender);
    }

    /**
     * @dev Owner-only: update the minimum ERC-20 balance threshold.
     * NOTE: Setting this to a very high value could lock all users out in ERC-20 mode.
     * @param newMinBalance New minimum balance in wei (with decimals)
     */
    function setMinBalance(uint256 newMinBalance) external onlyOwner {
        minTokenBalance = newMinBalance;
        emit AccessThresholdUpdated(newMinBalance);
    }

    /**
     * @dev Owner-only: switch between ERC-20 balance gating and NFT ownership gating.
     */
    function setGatingMode(bool _useNFTGating) external onlyOwner {
        useNFTGating = _useNFTGating;
        emit GatingModeUpdated(_useNFTGating);
    }
}
