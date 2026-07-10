# GatewrxGate — Design Choices

## Gating Mode: ERC-20 Balance vs ERC-721 Ownership

GatewrxGate supports both ERC-20 token balance gating and ERC-721 NFT ownership gating, switchable by the owner via `setGatingMode()`. The choice of ERC-20 as the default reflects the most common use case for DAOs and DeFi communities where governance token holding signals membership. NFT gating is offered as an alternative for NFT-native communities where ownership of a collection piece signals access rights.

Supporting both modes in a single contract avoids deploying separate gate contracts per use case, reducing gas costs and simplifying frontend integration — the frontend only needs to call `hasAccess(address)` regardless of which mode is active.

## Access Control: Ownable

`Ownable` from OpenZeppelin was chosen over custom role-based access control for simplicity and auditability. The gate contract has a single privileged actor (the project/protocol owner) who can update thresholds and switch gating modes. Full RBAC (AccessControl) would be overkill for this use case and adds unnecessary complexity.

## hasAccess() as a Public View Function

`hasAccess(address user)` is exposed as a public view function rather than being inlined only in the modifier. This design choice means:
- The frontend can call `hasAccess()` via `eth_call` (zero gas, read-only) to check access before submitting a transaction
- The same logic is reused in the `onlyTokenHolder` modifier — no duplicated access logic
- External contracts can integrate with GatewrxGate by calling `hasAccess()` directly

## Edge Cases Addressed

**Zero address for gate token/NFT:** The constructor reverts with a custom `ZeroAddress()` error if either token address is the zero address, preventing a misconfigured gate from being deployed.

**Owner locking everyone out via threshold changes:** If the owner sets `minTokenBalance` to an extremely high value in ERC-20 mode, all users would lose access. This is an intentional design trade-off — the owner is trusted to manage the protocol. In a production deployment, a timelock or multisig on the owner role would mitigate this risk. This edge case is documented here rather than prevented in-contract to keep the contract simple and auditable.

## Events

`AccessThresholdUpdated` and `GatingModeUpdated` are emitted on every admin change, enabling off-chain indexers and frontends to track configuration changes without re-reading contract state.
