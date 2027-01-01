import logging

from django.db import transaction, DatabaseError

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .serializers import IdentifierRequestSerializer
from .services import process_identifiers
from .models import IdentifierValidation

logger = logging.getLogger(__name__)


class IdentifierValidationView(APIView):

    def post(self, request):
        serializer = IdentifierRequestSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                {
                    "success": False,
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        identifiers = serializer.validated_data["identifiers"]

        result = process_identifiers(identifiers)

        records = [
            IdentifierValidation(
                identifier=item["identifier"],
                identifier_type=item["identifier_type"],
                is_valid=item["is_valid"],
                validation_result=item,
            )
            for item in result["results"]
        ]

        try:
            with transaction.atomic():
                IdentifierValidation.objects.bulk_create(records)

        except DatabaseError:
            logger.exception(
                "Database error while saving %d identifier validation record(s).",
                len(records),
            )
            return Response(
                {
                    "success": False,
                    "message": "Unable to save validation results. Please try again.",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "success": True,
                "message": "Identifier validation completed successfully.",
                "data": result,
            },
            status=status.HTTP_200_OK,
        )
