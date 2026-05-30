import hashlib
from django.utils import timezone

def simulate_eid_verification(user):
    """Simulates National eID verification. Replace with real govt API in production."""
    eid_hash = hashlib.sha256(user.eid_number.encode()).hexdigest()
    user.eid_verified    = True
    user.eid_verified_at = timezone.now()
    user.did             = f"did:ethr:0x{eid_hash[:40]}"
    user.wallet_address  = f"0x{eid_hash[:40]}"
    user.save()
    return True
