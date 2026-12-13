import hashlib
import secrets
import hmac

ITERATIONS = 100000

def hash_password(password: str) -> str:
    """Generate a cryptographically secure salted PBKDF2-SHA256 hash."""
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        ITERATIONS
    ).hex()
    return f"{salt}${key}"

def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against the stored salt$hash using constant-time comparison."""
    try:
        if '$' not in stored_hash:
            return False
        salt, key = stored_hash.split('$', 1)
        new_key = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt.encode('utf-8'),
            ITERATIONS
        ).hex()
        return hmac.compare_digest(new_key, key)
    except Exception:
        return False
