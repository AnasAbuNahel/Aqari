import pytest

from apps.listings.models import Favorite, Inquiry

pytestmark = pytest.mark.django_db


def test_only_published_listings_are_public(api, make_listing):
    live = make_listing()
    draft = make_listing(status="draft", title_en="Hidden")
    res = api.get("/api/listings/")
    assert [x["slug"] for x in res.data["results"]] == [live.slug]
    assert api.get(f"/api/listings/{draft.slug}/").status_code == 404
    card = res.data["results"][0]
    assert (
        card["currency"] == "SAR"
        and card["cover"].endswith(".webp")
        and card["city_name_ar"] == "الرياض"
    )


def test_filters_price_beds_kind_purpose_and_search(api, make_listing):
    make_listing(price=900000, bedrooms=3, kind="apartment", title_en="Cozy apartment")
    make_listing(price=3000000, bedrooms=6)
    make_listing(purpose="rent", rent_period="yearly", price=80000, kind="apartment")
    q = lambda s: [x["price"] for x in api.get(f"/api/listings/?{s}").data["results"]]  # noqa: E731
    assert q("purpose=sale&max_price=1000000") == ["900000"]
    assert q("purpose=sale&min_beds=5") == ["3000000"]
    assert sorted(q("kind=apartment")) == ["80000", "900000"]
    assert q("search=cozy") == ["900000"]
    assert q("purpose=sale&ordering=price") == ["900000", "3000000"]


def test_bbox_filter_for_the_map(api, make_listing):
    make_listing(lat=24.81, lng=46.61)
    make_listing(lat=21.60, lng=39.11)
    res = api.get("/api/listings/?bbox=46.0,24.0,47.0,25.0")
    assert res.data["count"] == 1
    assert api.get("/api/listings/?bbox=oops").status_code == 400


def test_amenity_filter(api, make_listing):
    make_listing(amenities=["pool", "parking"])
    make_listing(amenities=["parking"])
    assert api.get("/api/listings/?amenity=pool").data["count"] == 1
    assert api.get("/api/listings/?amenity=parking").data["count"] == 2


def test_views_are_counted_once_per_visitor(api, make_listing):
    listing = make_listing()
    for _ in range(3):
        api.get(f"/api/listings/{listing.slug}/", HTTP_USER_AGENT="A")
    api.get(f"/api/listings/{listing.slug}/", HTTP_USER_AGENT="B")
    listing.refresh_from_db()
    assert listing.views == 2


def test_detail_includes_agent_licence_and_similar(api, make_listing):
    listing = make_listing()
    make_listing(title_en="Another villa")
    make_listing(purpose="rent", rent_period="yearly", price=120000)
    d = api.get(f"/api/listings/{listing.slug}/").data
    assert d["agent"]["fal_license"] == "1100012345" and d["ad_license"] == "7100000001"
    assert d["price_per_m2"] == 6250 and d["is_favorite"] is False
    similar = api.get(f"/api/listings/{listing.slug}/similar/").data
    assert [x["title_en"] for x in similar] == ["Another villa"]  # same city and purpose only


def test_inquiry_validation_honeypot_and_throttle(api, make_listing, settings):
    listing = make_listing()
    url = f"/api/listings/{listing.slug}/inquire/"
    assert api.post(url, {"name": "A", "phone": "abc"}, format="json").status_code == 400
    assert (
        api.post(
            url, {"name": "Bot", "phone": "0500000000", "website": "spam.example"}, format="json"
        ).status_code
        == 201
    )
    assert Inquiry.objects.count() == 0  # honeypot: silently dropped
    ok = api.post(
        url, {"name": "Sara", "phone": "+966 55 111 2222", "message": "Hi"}, format="json"
    )
    assert ok.status_code == 201
    inq = Inquiry.objects.get()
    assert inq.agent == listing.agent and inq.phone == "+966551112222" and inq.stage == "new"
    codes = [
        api.post(url, {"name": "S", "phone": "0500000000"}, format="json").status_code
        for _ in range(6)
    ]
    assert 429 in codes


def test_favorites(api, make_listing, django_user_model):
    listing = make_listing()
    url = f"/api/listings/{listing.slug}/favorite/"
    assert api.post(url).status_code == 401
    api.force_authenticate(
        django_user_model.objects.create_user(email="b@example.com", password="Str0ng-pass!")
    )
    assert api.post(url).data == {"is_favorite": True}
    api.post(url)  # idempotent
    assert Favorite.objects.count() == 1
    assert api.get(f"/api/listings/{listing.slug}/").data["is_favorite"] is True
    assert api.get("/api/favorites/").data["count"] == 1
    assert api.delete(url).data == {"is_favorite": False}


def test_cities_and_market_index(api, make_listing, dubai):
    make_listing(price=2000000, area_m2=400)
    make_listing(price=3000000, area_m2=400)
    make_listing(kind="land", price=999999999, area_m2=1000)  # land excluded from the index
    cities = api.get("/api/cities/").data
    assert {c["name_en"]: c["listings_count"] for c in cities} == {"Riyadh": 3, "Dubai": 0}
    assert next(c for c in cities if c["name_en"] == "Dubai")["currency"] == "AED"
    market = api.get("/api/market/").data
    assert market == [
        {
            "city": market[0]["city"],
            "name_en": "Riyadh",
            "name_ar": "الرياض",
            "currency": "SAR",
            "purpose": "sale",
            "avg_price_per_m2": 6250,
            "count": 2,
        }
    ]


def test_spoofed_forwarded_for_cannot_dodge_the_inquiry_limit(api, make_listing, settings):
    settings.REST_FRAMEWORK = {**settings.REST_FRAMEWORK, "NUM_PROXIES": 1}  # nginx in front
    url = f"/api/listings/{make_listing().slug}/inquire/"
    codes = [
        api.post(
            url,
            {"name": "S", "phone": "0500000000"},
            format="json",
            HTTP_X_FORWARDED_FOR=f"10.0.0.{i}, 203.0.113.7",
        ).status_code  # nginx appends the real IP last
        for i in range(7)
    ]
    assert codes.count(201) == 5 and codes[-1] == 429
