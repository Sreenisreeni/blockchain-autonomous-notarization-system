"""
Deploy the Notarization smart contract to Ganache (local Ethereum).

Usage:
  1. Start Ganache:  ganache --port 8545
  2. Run:           python blockchain/scripts/deploy.py
  3. Copy the printed CONTRACT_ADDRESS into your backend/.env file
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from web3 import Web3
from solcx import compile_source, install_solc

install_solc('0.8.19')

GANACHE_URL = "http://127.0.0.1:8545"
CONTRACT_FILE = os.path.join(os.path.dirname(__file__), '..', 'contracts', 'Notarization.sol')

def deploy():
    w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
    if not w3.is_connected():
        print("❌ Cannot connect to Ganache. Make sure it's running on port 8545")
        sys.exit(1)

    print(f"✅ Connected to Ganache — {len(w3.eth.accounts)} accounts available")
    account = w3.eth.accounts[0]
    print(f"   Deploying from: {account}")

    with open(CONTRACT_FILE) as f:
        source = f.read()

    compiled = compile_source(source, output_values=['abi', 'bin'])
    _, contract_interface = compiled.popitem()

    Contract = w3.eth.contract(
        abi=contract_interface['abi'],
        bytecode=contract_interface['bin']
    )

    tx_hash = Contract.constructor().transact({'from': account, 'gas': 2000000})
    receipt  = w3.eth.wait_for_transaction_receipt(tx_hash)

    print(f"\n🎉 Contract deployed successfully!")
    print(f"   CONTRACT_ADDRESS = {receipt.contractAddress}")
    print(f"   Block:  {receipt.blockNumber}")
    print(f"   Gas:    {receipt.gasUsed}")
    print(f"\n👉 Add this to backend/.env:")
    print(f"   CONTRACT_ADDRESS={receipt.contractAddress}")

    # Save ABI for reference
    abi_path = os.path.join(os.path.dirname(__file__), '..', 'contract_abi.json')
    with open(abi_path, 'w') as f:
        json.dump(contract_interface['abi'], f, indent=2)
    print(f"   ABI saved to blockchain/contract_abi.json")

if __name__ == '__main__':
    deploy()
