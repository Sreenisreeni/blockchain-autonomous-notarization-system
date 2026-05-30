import hashlib

def compute_sha256(file_obj):
    sha256 = hashlib.sha256()
    file_obj.seek(0)
    for chunk in iter(lambda: file_obj.read(8192), b''):
        sha256.update(chunk)
    file_obj.seek(0)
    return sha256.hexdigest()

def upload_to_ipfs(file_obj, filename):
    """Upload to IPFS, falls back to simulation if no local IPFS node."""
    try:
        import ipfshttpclient
        from django.conf import settings
        client = ipfshttpclient.connect(f'/ip4/{settings.IPFS_HOST}/tcp/{settings.IPFS_PORT}/http')
        file_obj.seek(0)
        result  = client.add(file_obj, pin=True)
        cid     = result['Hash']
        return cid, f"https://ipfs.io/ipfs/{cid}"
    except Exception as e:
        print(f"[IPFS] Simulating upload — {e}")
        file_obj.seek(0)
        h   = hashlib.sha256(file_obj.read()).hexdigest()
        cid = f"Qm{h[:44]}"
        return cid, f"https://ipfs.io/ipfs/{cid}"
