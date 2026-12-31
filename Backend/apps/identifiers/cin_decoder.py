
from .validators import (
    validate_identifier,
    STATE_CODES,
    COMPANY_TYPES,
)


def decode_cin(cin):
    """
    Validate and decode a Corporate Identity Number.
    """

    validation = validate_identifier(cin)

    if (
        validation["identifier_type"] != "CIN"
        or not validation["is_valid"]
    ):
        return {
            "identifier": cin,
            "normalized_identifier": validation["normalized_identifier"],
            "identifier_type": validation["identifier_type"],
            "is_valid": False,
            "errors": validation["errors"],
            "details": None,
        }

    value = validation["normalized_identifier"]

    listing_code = value[0]
    industry_code = value[1:6]
    state_code = value[6:8]
    incorporation_year = int(value[8:12])
    company_type_code = value[12:15]
    registration_number = value[15:21]

    details = {
        "entity_type": "Company",
        "listing_status": (
            "Listed" if listing_code == "L" else "Unlisted"
        ),
        "industry_code": industry_code,
        "state_code": state_code,
        "state": STATE_CODES[state_code],
        "incorporation_year": incorporation_year,
        "company_type_code": company_type_code,
        "company_type": COMPANY_TYPES[company_type_code],
        "registration_number": registration_number,
    }

    return {
        "identifier": value,
        "identifier_type": "CIN",
        "is_valid": True,
        "errors": [],
        "details": details,
    }
