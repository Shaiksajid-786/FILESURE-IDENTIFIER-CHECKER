
from django.db import models


class IdentifierValidation(models.Model):
    identifier = models.CharField(max_length=50)
    identifier_type = models.CharField(max_length=10)
    is_valid = models.BooleanField(default=False)
    validation_result = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "identifier_validation"

    def __str__(self):
        return self.identifier
