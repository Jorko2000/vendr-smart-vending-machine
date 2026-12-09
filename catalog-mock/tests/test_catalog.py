from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_catalogue_returns_seed_products_with_valid_inventory_and_unique_prices():
    response = client.get("/catalog/products")
    assert response.status_code == 200
    products = response.json()
    assert len(products) >= 5
    assert all(0 <= product["stock"] <= 15 for product in products)
    prices = [product["priceCents"] for product in products]
    assert len(prices) == len(set(prices))


def test_catalogue_is_read_only():
    assert client.post("/catalog/products", json={}).status_code == 405
    assert client.put("/catalog/products/espresso", json={}).status_code in {404, 405}
