
import re
from datetime import date


# CIN and LLPIN format patterns
CIN_PATTERN = re.compile(
    r"^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$"
)

LLPIN_PATTERN = re.compile(
    r"^[A-Z]{3}-[0-9]{4}$"
)



# State and Union Territory codes used in MCA CIN references.
# Legacy entries are retained separately for older records.

STATE_CODES = {
    "AN": "Andaman and Nicobar Islands",
    "AP": "Andhra Pradesh",
    "AR": "Arunachal Pradesh",
    "AS": "Assam",
    "BR": "Bihar",
    "CG": "Chhattisgarh",
    "CH": "Chandigarh",
    "DD": "Daman and Diu (legacy)",
    "DH": "Dadra and Nagar Haveli",
    "DL": "Delhi",
    "GA": "Goa",
    "GJ": "Gujarat",
    "HP": "Himachal Pradesh",
    "HR": "Haryana",
    "JH": "Jharkhand",
    "JK": "Jammu and Kashmir",
    "KA": "Karnataka",
    "KL": "Kerala",
    "LD": "Lakshadweep",
    "MH": "Maharashtra",
    "ML": "Meghalaya",
    "MN": "Manipur",
    "MP": "Madhya Pradesh",
    "MZ": "Mizoram",
    "NL": "Nagaland",
    "OD": "Odisha",
    "PB": "Punjab",
    "PY": "Puducherry",
    "RJ": "Rajasthan",
    "SK": "Sikkim",
    "TS": "Telangana",
    "TN": "Tamil Nadu",
    "TR": "Tripura",
    "UK": "Uttarakhand",
    "UP": "Uttar Pradesh",
    "WB": "West Bengal",

    # Legacy codes requiring historical-record verification
    "DN": "Dadra and Nagar Haveli (legacy)",
    "OR": "Odisha (legacy)",
    "UT": "Uttarakhand (legacy)",
}


# Recognized CIN company type codes
COMPANY_TYPES = {
    "GOI": "Union Government Company",
    "SGC": "State Government Company",
    "PLC": "Public Limited Indian Non-Government Company",
    "PTC": "Private Limited Indian Non-Government Company",
    "FLC": "Public Limited Foreign Company",
    "FTC": "Private Limited Foreign Company",
    "ULL": "Unlimited Liability Public Company",
    "ULT": "Unlimited Liability Private Company",
    "GAP": "Guarantee and Association Public Company",
    "GAT": "Guarantee and Association Private Company",
    "NPL": "Section 25 Company",
    "OPC": "One Person Company",
}


def normalize_identifier(identifier):
    """Remove surrounding spaces and normalize to uppercase."""

    if not isinstance(identifier, str):
        return ""

    return identifier.strip().upper()


def validate_identifier(identifier):
    """Validate the structure of a CIN or LLPIN."""

    raw_value = identifier.strip() if isinstance(identifier, str) else ""
    value = normalize_identifier(raw_value)

    result = {
        "identifier": identifier,
        "normalized_identifier": value,
        "identifier_type": "UNKNOWN",
        "is_valid": False,
        "errors": [],
    }

    # Check empty input
    if not value:
        result["errors"].append("Identifier cannot be empty.")
        return result

    # Identify CIN candidates
    if len(value) == 21 or value.startswith(("L", "U")):

        result["identifier_type"] = "CIN"

        if len(value) != 21:
            result["errors"].append(
                f"CIN must contain exactly 21 characters; received {len(value)}."
            )
            return result

        if not CIN_PATTERN.fullmatch(value):
            result["errors"].append(
                "Invalid CIN structure. Expected "
                "L/U + 5 digits + 2 letters + 4 digits "
                "+ 3 letters + 6 digits."
            )
            return result

        state_code = value[6:8]
        incorporation_year = int(value[8:12])
        company_type = value[12:15]

        if state_code not in STATE_CODES:
            result["errors"].append(
                f"Unrecognized state code: {state_code}."
            )

        if incorporation_year == 0:
            result["errors"].append(
                "Incorporation year cannot be zero."
            )
        elif incorporation_year > date.today().year:
            result["errors"].append(
                "Incorporation year cannot be in the future."
            )

        if company_type not in COMPANY_TYPES:
            result["errors"].append(
                f"Unrecognized company type code: {company_type}."
            )

        result["is_valid"] = not result["errors"]
        return result

    # Identify LLPIN candidates
    elif re.fullmatch(r"[A-Z]{3}-?[0-9]{4}", value):

        result["identifier_type"] = "LLPIN"

        if raw_value != raw_value.upper():
            result["errors"].append(
            "LLPIN must contain uppercase letters."
        )
            return result

        if not LLPIN_PATTERN.fullmatch(value):
            result["errors"].append(
                "Invalid LLPIN structure. Expected three uppercase "
                "letters, a hyphen, and four digits (AAA-1234)."
            )
            return result

        result["is_valid"] = True
        return result

    # Unknown identifier format
    else:
        result["identifier_type"] = "UNKNOWN"
        result["errors"].append(
            "Unrecognized identifier. Enter a valid CIN or LLPIN format."
        )
        return result
