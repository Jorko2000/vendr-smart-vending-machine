package com.dxc.vending.catalog;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
public class CatalogController {
    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) { this.catalogService = catalogService; }

    /** Fetches seed data from the external mock service. The vending application never writes to it. */
    @GetMapping
    public List<ProductDto> products() { return catalogService.getInitialProducts(); }
}
