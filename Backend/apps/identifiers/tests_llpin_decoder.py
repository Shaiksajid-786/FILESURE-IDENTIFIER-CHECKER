
from .llpin_decoder import decode_llpin


test_llpins = [
    "AAA-1234",
    "AAB-5678",
    "INVALID123",
    "AAA1234",
    "AB-1234",
]


for llpin in test_llpins:
    result = decode_llpin(llpin)

    print("=" * 60)
    print("Input:", llpin)
    print("Type:", result["identifier_type"])
    print("Valid:", result["is_valid"])
    print("Errors:", result["errors"])
    print("Details:", result["details"])
