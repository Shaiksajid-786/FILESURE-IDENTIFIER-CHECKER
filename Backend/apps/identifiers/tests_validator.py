
from .validators import validate_identifier


test_identifiers = [
    "L17110MH1973PLC019786",
    "AAA-1234",
    "INVALID123",
    "L17110XX1973PLC019786",
    "L17110MH20ABPLC019786",
    "L17110MH1973XYZ019786",
    "L17110MH1973PLC",
]


for identifier in test_identifiers:
    result = validate_identifier(identifier)

    print("-" * 60)
    print("Input:", identifier)
    print("Type:", result["identifier_type"])
    print("Valid:", result["is_valid"])
    print("Errors:", result["errors"])
