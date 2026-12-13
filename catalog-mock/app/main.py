"""Read-only external catalogue mock used to seed the vending-machine application."""

from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

app = FastAPI(
    title="DXC Mock Product Catalogue",
    version="1.0.0",
    description="A deliberately read-only upstream resource for the vending-machine challenge.",
)


class Product(BaseModel):
    id: str
    sku: str
    name: str
    description: str
    category: str
    priceCents: int = Field(gt=0)
    stock: int = Field(ge=0, le=15)
    emoji: str
    accent: str


# Seed data is intentionally static. There are no write endpoints: client-side CRUD must
# never mutate this upstream resource.
PRODUCTS = [
    Product(id="espresso", sku="CAF-001", name="Double Espresso", description="A concentrated double shot with a smooth crema.", category="Coffee", priceCents=120, stock=15, emoji="☕", accent="amber"),
    Product(id="flat-white", sku="CAF-002", name="Flat White", description="Velvety steamed milk over a rich double espresso.", category="Coffee", priceCents=240, stock=15, emoji="🥛", accent="rose"),
    Product(id="matcha", sku="TEA-003", name="Iced Matcha Latte", description="Bright ceremonial-style matcha, lightly sweetened.", category="Tea", priceCents=310, stock=15, emoji="🍵", accent="mint"),
    Product(id="sparkling-water", sku="DRK-004", name="Sparkling Water", description="Crisp, chilled mineral water with fine bubbles.", category="Drinks", priceCents=90, stock=15, emoji="💧", accent="sky"),
    Product(id="protein-bar", sku="SNK-005", name="Protein Crunch Bar", description="A satisfying cocoa and peanut protein snack.", category="Snacks", priceCents=180, stock=15, emoji="🍫", accent="plum"),
    Product(id="trail-mix", sku="SNK-006", name="Trail Mix", description="A balanced handful of nuts, fruit and seeds.", category="Snacks", priceCents=210, stock=15, emoji="🥜", accent="lime"),
    Product(id="dark-chocolate", sku="SNK-007", name="Dark Chocolate", description="70% cocoa chocolate with a clean finish.", category="Snacks", priceCents=150, stock=15, emoji="🍫", accent="cocoa"),
    Product(id="cold-brew", sku="CAF-008", name="Vanilla Cold Brew", description="Slow-steeped coffee with a subtle vanilla note.", category="Coffee", priceCents=280, stock=15, emoji="🧋", accent="indigo"),
]



@app.get("/catalog/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "UP", "service": "mock-catalogue"}


@app.get("/catalog/products", response_model=list[Product], tags=["catalogue"])
def get_products() -> list[Product]:
    """Return the immutable seed product list; intentionally no POST/PUT/PATCH/DELETE routes."""
    return PRODUCTS


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def root():
    return """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1">
        <title>VENDR - Catalogue API</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                background: #101827;
                color: white;
                padding: 50px 20px;
                line-height: 1.6;
            }
            main {
                max-width: 700px;
                margin: auto;
            }
            h1 { color: #66e0bd; }
            a {
                display: block;
                padding: 16px;
                margin: 12px 0;
                background: #1d2b40;
                border-radius: 10px;
                color: #66e0bd;
                text-decoration: none;
            }
            a:hover { background: #293d57; }
        </style>
    </head>
    <body>
        <main>
            <h1>VENDR Catalogue API</h1>
            <p>DXC Smart Vending Machine</p>
            <p>Python FastAPI service is running.</p>

            <a href="/docs">API Documentation</a>
            <a href="/catalog/health">Service Health</a>
            <a href="/catalog/products">Product Catalogue</a>
        </main>
    </body>
    </html>
    """
