
from .validators import validate_identifier


def decode_llpin(llpin):
    """
    Validate and interpret the structural components
    of a Limited Liability Partnership Identification Number.
    """

    validation = validate_identifier(llpin)

    if (
        validation["identifier_type"] != "LLPIN"
        or not validation["is_valid"]
    ):
        return {
            "identifier": llpin,
            "normalized_identifier": validation["normalized_identifier"],
            "identifier_type": validation["identifier_type"],
            "is_valid": False,
            "errors": validation["errors"],
            "details": None,
        }

    value = validation["normalized_identifier"]

    letter_series = value[:3]
    serial_number = value[4:8]

    details = {
        "entity_type": "LLP",
        "letter_series": letter_series,
        "serial_number": serial_number,
        "listing_status": None,
        "state": None,
        "incorporation_year": None,
        "company_type": None,
        "information_note": (
            "LLPIN does not encode listing status, state, "
            "incorporation year or company type. "
            "These details require MCA master data lookup."
        ),
    }

    return {
        "identifier": value,
        "identifier_type": "LLPIN",
        "is_valid": True,
        "errors": [],
        "details": details,
    }
