from rest_framework.routers import SimpleRouter

from .views import WeightViewSet

router = SimpleRouter()
router.register("", WeightViewSet, basename="weights")

urlpatterns = router.urls
