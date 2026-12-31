
from django.urls import path
from .views import IdentifierValidationView

urlpatterns = [
    path(
        "validate/",
        IdentifierValidationView.as_view(),
        name="validate-identifiers"
    ),
]


