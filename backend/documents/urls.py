from rest_framework.routers import SimpleRouter

from .views import DocumentViewSet

router = SimpleRouter()
router.register("", DocumentViewSet, basename="documents")

urlpatterns = router.urls
