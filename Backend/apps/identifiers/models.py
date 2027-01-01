from django.db import models


class IdentifierValidation(models.Model):
    IDENTIFIER_TYPE_CHOICES = [
        ("CIN", "CIN"),
        ("LLPIN", "LLPIN"),
        ("UNKNOWN", "UNKNOWN"),
    ]

    identifier = models.CharField(max_length=50)
    identifier_type = models.CharField(
        max_length=10,
        choices=IDENTIFIER_TYPE_CHOICES,
    )
    is_valid = models.BooleanField(default=False)
    validation_result = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "identifier_validation"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    identifier_type__in=("CIN", "LLPIN", "UNKNOWN")
                ),
                name="chk_identifier_type",
            ),
        ]

    def __str__(self):
        return self.identifier
