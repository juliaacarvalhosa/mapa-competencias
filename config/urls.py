from django.http import JsonResponse
from django.urls import path
from django.views.generic import TemplateView
from django.views.decorators.cache import never_cache
from mapa.views import home, flow_competence, flow_material, sector_flow, submit_feedback, edit_card

urlpatterns = [
    path('sw.js', never_cache(TemplateView.as_view(
        template_name='mapa/service_worker.js', content_type='application/javascript',
    )), name='service-worker'),
    path('', home, name='home'),
    path('fluxo/materias-primas/<int:index>/', flow_material, name='flow_material'),
    path('fluxo/competencias/<str:code>/', flow_competence, name='flow_competence'),
    path('fluxo/mapa/', home, {'flow_catalog': True}, name='flow_catalog'),
    path('fluxo/', sector_flow, name='sector_flow'),
    path('mapa/feedback/', submit_feedback, name='submit_feedback'),
    path('mapa/cards/edit/', edit_card, name='edit_card'),
    path("health/", lambda request: JsonResponse({"status": "ok"})),
]

