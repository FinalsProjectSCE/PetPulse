from rest_framework.routers import SimpleRouter

from .views import AccessViewSet

router = SimpleRouter()
router.register("", AccessViewSet, basename="pet-access")

urlpatterns = router.urls
