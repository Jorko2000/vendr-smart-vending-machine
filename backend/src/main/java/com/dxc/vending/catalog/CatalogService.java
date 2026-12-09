package com.dxc.vending.catalog;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;

/** Read-only adapter to the separately deployed mock catalogue resource. */
@Service
public class CatalogService {
    private final RestClient restClient;

    public CatalogService(RestClient.Builder builder, @Value("${catalog.api-url}") String catalogApiUrl) {
        this.restClient = builder.baseUrl(catalogApiUrl).build();
    }

    public List<ProductDto> getInitialProducts() {
        List<ProductDto> products = restClient.get()
                .uri("/catalog/products")
                .retrieve()
                .body(new ParameterizedTypeReference<List<ProductDto>>() { });
        if (products == null || products.isEmpty()) {
            throw new IllegalStateException("The mock catalogue returned no products.");
        }
        return List.copyOf(products);
    }
}
