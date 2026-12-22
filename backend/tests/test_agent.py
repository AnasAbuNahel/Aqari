import pytest

from apps.listings.models import Inquiry, Listing
from conftest import png_bytes

pytestmark = pytest.mark.django_db


def body(city, **kw):
    return {
        "purpose": "sale",
        "kind": "villa",
        "title_en": "New villa",
        "title_ar": "فيلا جديدة",
        "price": "1800000",
        "city": city.id,
        "district": city.districts.first().id,
        "lat": 24.8,
        "lng": 46.6,
        "bedrooms": 5,
        "bathrooms": 4,
        "area_m2": 350,
        "amenities": ["pool", "parking"],
        **kw,
    }


def test_broker_profile_requires_valid_fal_licence(api, django_user_model):
    api.force_authenticate(
        django_user_model.objects.create_user(email="n@example.com", password="Str0ng-pass!")
    )
    assert api.get("/api/agent/profile/").status_code == 404
    assert api.get("/api/agent/listings/").status_code == 403
    bad = api.put(
        "/api/agent/profile/",
        {"display_name": "N", "fal_license": "123", "phone": "+966500000000"},
        format="json",
    )
    assert bad.status_code == 400
    ok = api.put(
        "/api/agent/profile/",
        {
            "display_name": "N",
            "fal_license": "1234567890",
            "phone": "+966500000000",
            "verified": True,
        },
        format="json",
    )
    assert ok.status_code == 201 and ok.data["verified"] is False  # only staff can verify


def test_listing_lifecycle_draft_submit_approve_close(
    agent_api, riyadh, upload, api, django_user_model
):
    created = agent_api.post("/api/agent/listings/", body(riyadh), format="json")
    assert created.status_code == 201 and created.data["status"] == "draft"
    lid = created.data["id"]
    assert agent_api.post(f"/api/agent/listings/{lid}/submit/").status_code == 400  # no photo yet
    assert (
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": upload()}, format="multipart"
        ).status_code
        == 201
    )
    no_licence = agent_api.post(f"/api/agent/listings/{lid}/submit/")
    assert (
        no_licence.status_code == 400 and "ad_license" in no_licence.data
    )  # Saudi listings need a REGA ad licence
    agent_api.patch(f"/api/agent/listings/{lid}/", {"ad_license": "7100000009"}, format="json")
    assert agent_api.post(f"/api/agent/listings/{lid}/submit/").data["status"] == "pending"

    staff = django_user_model.objects.create_user(
        email="s@example.com", password="Str0ng-pass!", is_staff=True
    )
    mod = api.__class__()
    mod.force_authenticate(staff)
    assert [x["id"] for x in mod.get("/api/moderation/").data["results"]] == [lid]
    assert mod.post(f"/api/moderation/{lid}/reject/", {}, format="json").status_code == 400
    assert mod.post(f"/api/moderation/{lid}/approve/").data == {"status": "published"}
    assert Listing.objects.get(pk=lid).published_at is not None

    edited = agent_api.patch(f"/api/agent/listings/{lid}/", {"price": "1750000"}, format="json")
    assert edited.data["status"] == "pending"  # edits to live listings go back to review
    mod.post(f"/api/moderation/{lid}/approve/")
    assert agent_api.post(f"/api/agent/listings/{lid}/close/").data["status"] == "closed"
    assert (
        agent_api.patch(f"/api/agent/listings/{lid}/", {"price": "1"}, format="json").status_code
        == 400
    )


def test_moderation_is_staff_only(agent_api):
    assert agent_api.get("/api/moderation/").status_code == 403


def test_uae_listing_needs_no_rega_licence(agent_api, dubai, upload):
    lid = agent_api.post("/api/agent/listings/", body(dubai), format="json").data["id"]
    agent_api.post(f"/api/agent/listings/{lid}/images/", {"image": upload()}, format="multipart")
    assert agent_api.post(f"/api/agent/listings/{lid}/submit/").data["status"] == "pending"


def test_validation_rules(agent_api, riyadh, dubai):
    other_district = dubai.districts.first().id
    assert (
        agent_api.post(
            "/api/agent/listings/", body(riyadh, district=other_district), format="json"
        ).status_code
        == 400
    )
    assert (
        agent_api.post(
            "/api/agent/listings/", body(riyadh, purpose="rent"), format="json"
        ).status_code
        == 400
    )
    assert (
        agent_api.post(
            "/api/agent/listings/", body(riyadh, amenities=["helipad"]), format="json"
        ).status_code
        == 400
    )
    land = agent_api.post(
        "/api/agent/listings/", body(riyadh, kind="land", bedrooms=4), format="json"
    )
    assert land.status_code == 201 and land.data["bedrooms"] == 0


def test_photo_upload_reencodes_to_webp_and_strips_exif(agent_api, riyadh, upload):
    from PIL import Image

    lid = agent_api.post("/api/agent/listings/", body(riyadh), format="json").data["id"]
    exif = Image.Exif()
    exif[0x8825] = {2: (24.0, 42.0, 0.0)}  # GPSInfo
    jpeg = png_bytes((3000, 1500), "JPEG", exif=exif.tobytes())
    res = agent_api.post(
        f"/api/agent/listings/{lid}/images/", {"image": upload("p.jpg", jpeg)}, format="multipart"
    )
    assert res.status_code == 201 and res.data["width"] == 2000 and res.data["height"] == 1000
    stored = Listing.objects.get(pk=lid).images.get()
    with Image.open(stored.image.path) as img:
        assert img.format == "WEBP" and not img.getexif()


def test_upload_rejects_non_images_and_too_many(agent_api, riyadh, upload, settings):
    lid = agent_api.post("/api/agent/listings/", body(riyadh), format="json").data["id"]
    fake = upload("evil.png", b"<?php echo 'hi'; ?>")
    assert (
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": fake}, format="multipart"
        ).status_code
        == 400
    )
    gif = upload("a.gif", png_bytes(fmt="GIF"))
    assert (
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": gif}, format="multipart"
        ).status_code
        == 400
    )
    settings.MAX_IMAGES_PER_LISTING = 2
    for _ in range(2):
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": upload()}, format="multipart"
        )
    assert (
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": upload()}, format="multipart"
        ).status_code
        == 400
    )


def test_cover_photo_reorder_and_delete(agent_api, riyadh, upload):
    lid = agent_api.post("/api/agent/listings/", body(riyadh), format="json").data["id"]
    ids = [
        agent_api.post(
            f"/api/agent/listings/{lid}/images/", {"image": upload()}, format="multipart"
        ).data["id"]
        for _ in range(3)
    ]
    assert agent_api.post(f"/api/agent/listings/{lid}/images/{ids[2]}/cover/").status_code == 204
    assert [i["id"] for i in agent_api.get(f"/api/agent/listings/{lid}/").data["images"]] == [
        ids[2],
        ids[0],
        ids[1],
    ]
    assert agent_api.delete(f"/api/agent/listings/{lid}/images/{ids[0]}/").status_code == 204
    assert len(agent_api.get(f"/api/agent/listings/{lid}/").data["images"]) == 2


def test_brokers_only_see_their_own_listings_and_leads(agent_api, make_listing, django_user_model):
    from rest_framework.test import APIClient

    from apps.listings.models import AgentProfile

    api = APIClient()

    listing = make_listing()
    Inquiry.objects.create(listing=listing, agent=listing.agent, name="Sara", phone="+966500000000")
    other = django_user_model.objects.create_user(email="o@example.com", password="Str0ng-pass!")
    AgentProfile.objects.create(
        user=other, display_name="O", fal_license="2200011122", phone="+971500000000"
    )
    api.force_authenticate(other)
    assert api.get("/api/agent/listings/").data["count"] == 0
    assert api.get(f"/api/agent/listings/{listing.id}/").status_code == 404
    assert api.get("/api/agent/inquiries/").data["count"] == 0
    assert agent_api.get("/api/agent/inquiries/").data["count"] == 1


def test_lead_pipeline_and_notes(agent_api, make_listing):
    listing = make_listing()
    inq = Inquiry.objects.create(
        listing=listing, agent=listing.agent, name="Sara", phone="+966500000000"
    )
    res = agent_api.patch(
        f"/api/agent/inquiries/{inq.id}/", {"stage": "viewing", "name": "Hacked"}, format="json"
    )
    assert (
        res.data["stage"] == "viewing" and res.data["name"] == "Sara"
    )  # contact details are read-only
    assert (
        agent_api.patch(
            f"/api/agent/inquiries/{inq.id}/", {"stage": "bogus"}, format="json"
        ).status_code
        == 400
    )
    agent_api.post(
        f"/api/agent/inquiries/{inq.id}/notes/", {"text": "Viewing Saturday 5pm"}, format="json"
    )
    assert [n["text"] for n in agent_api.get(f"/api/agent/inquiries/{inq.id}/").data["notes"]] == [
        "Viewing Saturday 5pm"
    ]
    assert agent_api.get("/api/agent/inquiries/?stage=viewing").data["count"] == 1


def test_dashboard(agent_api, make_listing):
    listing = make_listing(views=40)
    make_listing(status="draft")
    for stage in ("new", "won", "won", "lost"):
        Inquiry.objects.create(
            listing=listing, agent=listing.agent, name="X", phone="+966500000000", stage=stage
        )
    d = agent_api.get("/api/agent/dashboard/").data
    assert d["listings"] == {"published": 1, "draft": 1} and d["views"] == 40
    assert d["leads"]["won"] == 2 and d["win_rate"] == 67 and d["new_this_week"] == 4
    assert d["top_listings"][0]["inquiries"] == 4
