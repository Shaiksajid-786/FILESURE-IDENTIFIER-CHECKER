
from .services import process_identifiers


sample_identifiers = [
    "L17110MH1973PLC019786",
    "AAA-1234",
    "INVALID123",
    "U74140DL2020PTC123456",
    "AAB-5678",
]

response = process_identifiers(sample_identifiers)

print("SUMMARY")
print(response["summary"])

print("\nINDIVIDUAL RESULTS")

for item in response["results"]:
    print("-" * 50)
    print("Identifier:", item["identifier"])
    print("Type:", item["identifier_type"])
    print("Valid:", item["is_valid"])
    print("Errors:", item["errors"])
    print("Details:", item["details"])
