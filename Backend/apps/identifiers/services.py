
from .validators import validate_identifier
from .cin_decoder import decode_cin
from .llpin_decoder import decode_llpin


def process_identifier(identifier):
    """Process one CIN or LLPIN."""

    validation = validate_identifier(identifier)

    if not validation["is_valid"]:
        return {
            "identifier": identifier,
            "normalized_identifier": validation["normalized_identifier"],
            "identifier_type": validation["identifier_type"],
            "is_valid": False,
            "errors": validation["errors"],
            "details": None,
        }

    identifier_type = validation["identifier_type"]

    if identifier_type == "CIN":
        result = decode_cin(identifier)
    elif identifier_type == "LLPIN":
        result = decode_llpin(identifier)
    else:
        return {
            "identifier": identifier,
            "normalized_identifier": validation["normalized_identifier"],
            "identifier_type": "UNKNOWN",
            "is_valid": False,
            "errors": ["Unsupported identifier type."],
            "details": None,
        }

    result["normalized_identifier"] = validation["normalized_identifier"]
    return result


def process_identifiers(identifiers):
    """Process multiple identifiers independently."""

    results = [
        process_identifier(identifier)
        for identifier in identifiers
    ]

    total = len(results)
    valid = sum(item["is_valid"] for item in results)

    return {
        "summary": {
            "total": total,
            "valid": valid,
            "invalid": total - valid,
            "companies": sum(
                item["identifier_type"] == "CIN"
                and item["is_valid"]
                for item in results
            ),
            "llps": sum(
                item["identifier_type"] == "LLPIN"
                and item["is_valid"]
                for item in results
            ),
        },
        "results": results,
    }
