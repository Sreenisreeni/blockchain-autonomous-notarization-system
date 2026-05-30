// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title DocumentNotarization
 * @dev Stores SHA-256 document hashes on Ethereum for tamper-proof notarization
 * @author BANS Final Year Project
 */
contract DocumentNotarization {

    struct NotarizedDoc {
        address notarizer;
        uint256 timestamp;
        bool    exists;
    }

    mapping(string => NotarizedDoc) private documents;
    address public owner;
    uint256 public totalDocuments;

    event DocumentNotarized(string indexed docHash, address indexed notarizer, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Notarize a document by storing its SHA-256 hash
     * @param docHash The SHA-256 hash of the document (as hex string)
     */
    function notarizeDocument(string memory docHash) public {
        require(!documents[docHash].exists, "Document already notarized");
        require(bytes(docHash).length == 64, "Invalid hash length");

        documents[docHash] = NotarizedDoc({
            notarizer: msg.sender,
            timestamp: block.timestamp,
            exists:    true
        });
        totalDocuments++;
        emit DocumentNotarized(docHash, msg.sender, block.timestamp);
    }

    /**
     * @dev Verify a document exists and get its notarization details
     * @param docHash The SHA-256 hash to check
     */
    function verifyDocument(string memory docHash)
        public view
        returns (bool exists, address notarizer, uint256 timestamp)
    {
        NotarizedDoc memory doc = documents[docHash];
        return (doc.exists, doc.notarizer, doc.timestamp);
    }
}
