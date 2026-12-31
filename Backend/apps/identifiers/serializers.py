
from rest_framework import serializers


class IdentifierRequestSerializer(serializers.Serializer):
    identifiers = serializers.ListField(
        child=serializers.CharField(
            allow_blank=False,
            trim_whitespace=True
        ),
        allow_empty=False
    )

    def validate_identifiers(self, value):
        if len(value) > 100:
            raise serializers.ValidationError(
                "You can validate a maximum of 100 identifiers at a time."
            )

        return value
