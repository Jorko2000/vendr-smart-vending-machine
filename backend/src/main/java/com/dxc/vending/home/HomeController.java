package com.dxc.vending.home;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE)
    public String home() {
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport"
                      content="width=device-width, initial-scale=1">
                <title>VENDR | Backend</title>
                <style>
                    body {
                        margin: 0;
                        padding: 50px 20px;
                        font-family: Arial, sans-serif;
                        background: #101827;
                        color: white;
                    }
                    main {
                        max-width: 800px;
                        margin: auto;
                    }
                    h1 { color: #66e0bd; }
                    .links {
                        display: grid;
                        grid-template-columns:
                            repeat(auto-fit, minmax(210px, 1fr));
                        gap: 15px;
                    }
                    a {
                        display: block;
                        padding: 22px;
                        border: 1px solid #34445c;
                        border-radius: 12px;
                        background: #1b293d;
                        color: white;
                        text-decoration: none;
                    }
                    a:hover { border-color: #66e0bd; }
                    p { color: #aebbd0; }
                </style>
            </head>
            <body>
                <main>
                    <h1>VENDR API</h1>
                    <p>
                        DXC Smart Vending Machine.
                        Spring Boot backend is running.
                    </p>

                    <div class="links">
                        <a href="/swagger-ui.html">
                            <h3>Swagger UI</h3>
                            API documentation
                        </a>

                        <a href="/api-docs">
                            <h3>OpenAPI</h3>
                            API specification
                        </a>

                        <a href="/api/v1/products">
                            <h3>Products</h3>
                            Product catalogue
                        </a>

                        <a href="/api/v1/machine/state">
                            <h3>Machine State</h3>
                            Machine information
                        </a>

                        <a href="/actuator/health">
                            <h3>Health</h3>
                            Backend status
                        </a>

                        <a href="/actuator/prometheus">
                            <h3>Monitoring</h3>
                            Prometheus metrics
                        </a>
                    </div>
                </main>
            </body>
            </html>
            """;
    }
}
