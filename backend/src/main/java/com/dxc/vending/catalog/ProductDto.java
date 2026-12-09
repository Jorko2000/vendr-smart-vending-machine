package com.dxc.vending.catalog;

public record ProductDto(
        String id,
        String sku,
        String name,
        String description,
        String category,
        int priceCents,
        int stock,
        String emoji,
        String accent
) { }
