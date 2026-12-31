
from .cin_decoder import decode_cin


test_cins = [
    "L17110MH1973PLC019786",
    "U74140DL2020PTC123456",
    "INVALID123",
]


for cin in test_cins:
    result = decode_cin(cin)

    print("=" * 60)
    print("Input:", cin)
    print("Valid:", result["is_valid"])
    print("Errors:", result["errors"])
    print("Details:", result["details"])
