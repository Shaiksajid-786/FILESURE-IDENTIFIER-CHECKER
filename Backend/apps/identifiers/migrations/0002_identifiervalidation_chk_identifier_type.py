from django.db import migrations, models


CONSTRAINT_NAME = "chk_identifier_type"


def drop_legacy_constraint_if_exists(apps, schema_editor):
    """
    On PostgreSQL, safely drop any pre-existing `chk_identifier_type`
    constraint (for example, one created manually without 'UNKNOWN')
    before AddConstraint creates the updated constraint.
    """
    if schema_editor.connection.vendor != "postgresql":
        return

    model = apps.get_model("identifiers", "IdentifierValidation")
    quoted_table = schema_editor.quote_name(model._meta.db_table)
    quoted_constraint = schema_editor.quote_name(CONSTRAINT_NAME)
    schema_editor.execute(
        f"ALTER TABLE {quoted_table} "
        f"DROP CONSTRAINT IF EXISTS {quoted_constraint};"
    )


class Migration(migrations.Migration):

    dependencies = [
        ("identifiers", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            drop_legacy_constraint_if_exists,
            reverse_code=migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="identifiervalidation",
            name="identifier_type",
            field=models.CharField(
                choices=[
                    ("CIN", "CIN"),
                    ("LLPIN", "LLPIN"),
                    ("UNKNOWN", "UNKNOWN"),
                ],
                max_length=10,
            ),
        ),
        migrations.AddConstraint(
            model_name="identifiervalidation",
            constraint=models.CheckConstraint(
                condition=models.Q(
                    identifier_type__in=("CIN", "LLPIN", "UNKNOWN")
                ),
                name=CONSTRAINT_NAME,
            ),
        ),
    ]
